import { useForm } from "react-hook-form";
import type { UseFormProps } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const getZodDefaults = <T extends z.ZodType>(
  schema: T,
): Partial<z.infer<T>> => {
  if (schema instanceof z.ZodObject) {
    const defaults: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(schema.shape)) {
      if (value instanceof z.ZodDefault) {
        defaults[key] = value._def.defaultValue();
      } else if (
        value instanceof z.ZodObject ||
        value instanceof z.ZodIntersection ||
        value instanceof z.ZodDiscriminatedUnion
      ) {
        const nestedDefaults = getZodDefaults(value);
        if (Object.keys(nestedDefaults).length > 0) {
          defaults[key] = nestedDefaults;
        }
      }
    }
    return defaults as Partial<z.infer<T>>;
  }

  if (schema instanceof z.ZodIntersection) {
    const leftDefaults = getZodDefaults(schema._def.left);
    const rightDefaults = getZodDefaults(schema._def.right);
    return {
      ...leftDefaults,
      ...rightDefaults,
    } as Partial<z.infer<T>>;
  }

  if (schema instanceof z.ZodDiscriminatedUnion) {
    // For discriminated unions, we don't set defaults since they require explicit type selection
    return {};
  }

  return {};
};

export const useZodForm = <T extends z.ZodType>(
  schema: T,
  options: Omit<UseFormProps<z.infer<T>>, "resolver"> = {},
) =>
  useForm<z.infer<T>>({
    resolver: zodResolver(schema as any),
    ...options,
    defaultValues: {
      ...getZodDefaults(schema),
      ...options.defaultValues,
    },
  });
