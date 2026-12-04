namespace ConsoleApp1;

public sealed class BatchJobRequest
{
    public bool Transactional { get; set; } = true;
    public List<EngineRequest> Requests { get; set; } = [];
}
