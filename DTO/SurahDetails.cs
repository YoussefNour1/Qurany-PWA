namespace Razor_Project.DTO
{
    public record SurahDetails
    {
        public SurahDTO Surah { get; set; }
        public List<Verse> Verses { get; init; }
    }
}
