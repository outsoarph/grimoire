export class SchemaDefinitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SchemaDefinitionError";
  }
}

type JsonObject = Record<string, unknown>;
const DIALECT = "https://json-schema.org/draft/2020-12/schema";
const SUPPORTED_TYPES = new Set(["object", "array", "string", "integer", "number", "boolean"]);
const SUPPORTED_KEYWORDS = new Set([
  "$schema", "$id", "title", "type", "properties", "required", "additionalProperties",
  "const", "enum", "minLength", "pattern", "minimum", "minItems", "uniqueItems", "items", "format",
  "if", "then", "else",
]);

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (isObject(value)) {
    return "{" + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}";
  }
  const encoded = JSON.stringify(value);
  return encoded === undefined ? "undefined" : encoded;
}

function assertSchemaShape(value: unknown, path: string): asserts value is JsonObject {
  if (!isObject(value)) throw new SchemaDefinitionError(path + " must be an object.");
  for (const key of Object.keys(value)) {
    if (!SUPPORTED_KEYWORDS.has(key)) {
      throw new SchemaDefinitionError(path + " uses unsupported keyword " + key + ".");
    }
  }

  if (value.type !== undefined &&
      (typeof value.type !== "string" || !SUPPORTED_TYPES.has(value.type))) {
    throw new SchemaDefinitionError(path + " uses an unsupported type.");
  }
  if (value.required !== undefined &&
      (!Array.isArray(value.required) || value.required.some(item => typeof item !== "string"))) {
    throw new SchemaDefinitionError(path + ".required must be a string array.");
  }
  if (value.enum !== undefined && !Array.isArray(value.enum)) {
    throw new SchemaDefinitionError(path + ".enum must be an array.");
  }
  if (value.pattern !== undefined) {
    if (typeof value.pattern !== "string") {
      throw new SchemaDefinitionError(path + ".pattern must be a string.");
    }
    try {
      new RegExp(value.pattern);
    } catch {
      throw new SchemaDefinitionError(path + ".pattern is invalid.");
    }
  }
  if (value.format !== undefined && value.format !== "date-time") {
    throw new SchemaDefinitionError(path + ".format uses an unsupported format.");
  }
  if (value.minLength !== undefined &&
      (typeof value.minLength !== "number" || !Number.isSafeInteger(value.minLength) || value.minLength < 0)) {
    throw new SchemaDefinitionError(path + ".minLength must be a nonnegative integer.");
  }
  if (value.minimum !== undefined &&
      (typeof value.minimum !== "number" || !Number.isFinite(value.minimum))) {
    throw new SchemaDefinitionError(path + ".minimum must be a finite number.");
  }
  if (value.minItems !== undefined &&
      (typeof value.minItems !== "number" || !Number.isSafeInteger(value.minItems) || value.minItems < 0)) {
    throw new SchemaDefinitionError(path + ".minItems must be a nonnegative integer.");
  }
  if (value.uniqueItems !== undefined && typeof value.uniqueItems !== "boolean") {
    throw new SchemaDefinitionError(path + ".uniqueItems must be boolean.");
  }

  if (value.properties !== undefined) {
    if (!isObject(value.properties)) throw new SchemaDefinitionError(path + ".properties must be an object.");
    for (const [key, child] of Object.entries(value.properties)) {
      assertSchemaShape(child, path + ".properties." + key);
    }
  }
  for (const keyword of ["if", "then", "else"] as const) {
    if (value[keyword] !== undefined) assertSchemaShape(value[keyword], path + "." + keyword);
  }
  if (value.items !== undefined) assertSchemaShape(value.items, path + ".items");
  if (value.additionalProperties !== undefined &&
      typeof value.additionalProperties !== "boolean") {
    assertSchemaShape(value.additionalProperties, path + ".additionalProperties");
  }
}

function matchesType(value: unknown, type: string): boolean {
  switch (type) {
    case "object": return isObject(value);
    case "array": return Array.isArray(value);
    case "string": return typeof value === "string";
    case "integer": return typeof value === "number" && Number.isSafeInteger(value);
    case "number": return typeof value === "number" && Number.isFinite(value);
    case "boolean": return typeof value === "boolean";
    default: return false;
  }
}

function isDateTime(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) return false;
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, , , offsetHourText, offsetMinuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const monthDays = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > monthDays[month - 1] ||
      hour > 23 || minute > 59 || second > 59) return false;
  if (offsetHourText !== undefined && (Number(offsetHourText) > 23 || Number(offsetMinuteText) > 59)) return false;
  return true;
}

function validateValue(value: unknown, schema: JsonObject, path: string, issues: string[]): void {
  if (issues.length >= 50) return;

  if (typeof schema.type === "string" && !matchesType(value, schema.type)) {
    issues.push(path + " must be " + schema.type + ".");
    return;
  }

  if (Object.prototype.hasOwnProperty.call(schema, "const") && stable(value) !== stable(schema.const)) {
    issues.push(path + " does not match the required constant.");
  }
  if (Array.isArray(schema.enum) && !schema.enum.some(item => stable(item) === stable(value))) {
    issues.push(path + " is not an allowed value.");
  }

  if (isObject(schema.if)) {
    const conditionIssues: string[] = [];
    validateValue(value, schema.if, path, conditionIssues);
    const branch = conditionIssues.length === 0 ? schema.then : schema.else;
    if (isObject(branch)) validateValue(value, branch, path, issues);
  }

  if (typeof value === "string") {
    if (typeof schema.minLength === "number" && Array.from(value).length < schema.minLength) {
      issues.push(path + " is shorter than the minimum length.");
    }
    if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(value)) {
      issues.push(path + " does not match the required pattern.");
    }
    if (schema.format === "date-time" && !isDateTime(value)) {
      issues.push(path + " must be an ISO 8601 date-time.");
    }
  }

  if (typeof value === "number" && typeof schema.minimum === "number" && value < schema.minimum) {
    issues.push(path + " is below the minimum value.");
  }

  if (Array.isArray(value)) {
    if (typeof schema.minItems === "number" && value.length < schema.minItems) {
      issues.push(path + " has fewer than the minimum number of items.");
    }
    if (schema.uniqueItems === true && new Set(value.map(stable)).size !== value.length) {
      issues.push(path + " must not contain duplicate items.");
    }
    if (schema.items !== undefined && isObject(schema.items)) {
      value.forEach((item, index) => validateValue(item, schema.items as JsonObject, path + "[" + index + "]", issues));
    }
  }

  if (isObject(value)) {
    const properties = isObject(schema.properties) ? schema.properties : {};
    if (Array.isArray(schema.required)) {
      for (const key of schema.required) {
        if (typeof key === "string" && !Object.prototype.hasOwnProperty.call(value, key)) {
          issues.push(path + "." + key + " is required.");
        }
      }
    }
    for (const [key, childSchema] of Object.entries(properties)) {
      if (Object.prototype.hasOwnProperty.call(value, key) && isObject(childSchema)) {
        validateValue(value[key], childSchema, path + "." + key, issues);
      }
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.prototype.hasOwnProperty.call(properties, key)) {
          issues.push(path + "." + key + " is not allowed.");
        }
      }
    } else if (isObject(schema.additionalProperties)) {
      for (const [key, child] of Object.entries(value)) {
        if (!Object.prototype.hasOwnProperty.call(properties, key)) {
          validateValue(child, schema.additionalProperties, path + "." + key, issues);
        }
      }
    }
  }
}

export function validateAgainstSchema(value: unknown, schemaValue: unknown): string[] {
  assertSchemaShape(schemaValue, "schema");
  const schema = schemaValue;
  if (schema.$schema !== DIALECT) {
    throw new SchemaDefinitionError("Only the JSON Schema 2020-12 dialect is supported.");
  }
  const issues: string[] = [];
  validateValue(value, schema, "config", issues);
  return issues;
}
