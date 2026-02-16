namespace Razor_Project.DTO
{
    public record SurahDTO(
    int Id,
    string Revelation_Place,
    int Revelation_Order,
    bool Bismillah_Pre,
    string Name_Simple,
    string Name_Complex,
    string Name_Arabic,
    int Verses_Count,
    List<int> Pages,
    Translation TranslatedName
);

}
