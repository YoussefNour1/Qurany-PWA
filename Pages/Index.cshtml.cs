using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Caching.Memory;
using Razor_Project.DTO;
using System.Text.Json;

public class IndexModel : PageModel
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IMemoryCache _cache;

    public IndexModel(IHttpClientFactory httpClientFactory, IMemoryCache cache)
    {
        _httpClientFactory = httpClientFactory;
        _cache = cache;
    }

    public List<SurahDTO> Surahs { get; set; } = [];

    public async Task OnGetAsync()
    {
        var cachedSurahs = new List<SurahDTO>();
        if (!_cache.TryGetValue("surahs", out cachedSurahs))
        {
            var client = _httpClientFactory.CreateClient();
            var response = await client.GetAsync("https://api.quran.com/api/v4/chapters?language=ar");

            if (response.IsSuccessStatusCode)
            {
                var content = await response.Content.ReadAsStringAsync();
                var data = JsonSerializer.Deserialize<ChaptersResponse>(content, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                cachedSurahs = data?.Chapters ?? [];
                Console.WriteLine(cachedSurahs[0].Name_Arabic);
                // Cache the data for 1 day
                _cache.Set("surahs", cachedSurahs, TimeSpan.FromDays(1));
            }
        }
        Surahs = cachedSurahs;
    }
}
