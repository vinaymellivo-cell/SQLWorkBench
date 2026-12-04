namespace ConsoleApp1;

public sealed class CliParseResult
{
    public bool ShowHelp { get; init; }
    public string? ConfigPath { get; init; }
    public OutputFormat OutputFormat { get; init; } = OutputFormat.Text;
    public EngineRequest? SingleRequest { get; init; }
    public BatchJobRequest? BatchRequest { get; init; }
}
