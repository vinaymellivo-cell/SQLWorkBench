using System.Text.Json;

namespace ConsoleApp1;

internal static class JsonValueNormalizer
{
    public static object? Normalize(object? value)
    {
        if (value is not JsonElement element)
        {
            return value;
        }

        return element.ValueKind switch
        {
            JsonValueKind.Null or JsonValueKind.Undefined => null,
            JsonValueKind.True => true,
            JsonValueKind.False => false,
            JsonValueKind.String => element.GetString(),
            JsonValueKind.Number => element.TryGetInt64(out long longValue)
                ? longValue
                : element.TryGetDecimal(out decimal decimalValue)
                    ? decimalValue
                    : element.GetDouble(),
            JsonValueKind.Array => element.EnumerateArray().Select(item => Normalize(item)).ToList(),
            _ => element.GetRawText()
        };
    }
}
