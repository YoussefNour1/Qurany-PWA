using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Caching.Memory;
using Razor_Project.DTO;
using System.Text.Json;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Razor_Project.Pages
{
    public class SurahModel : PageModel
    {
        private readonly ILogger<SurahModel> _logger;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IMemoryCache _cache;

        public SurahModel(ILogger<SurahModel> logger, IHttpClientFactory httpClientFactory, IMemoryCache cache)
        {
            _logger = logger;
            _httpClientFactory = httpClientFactory;
            _cache = cache;
        }

        public SurahDetails SurahDetails { get; set; } = new();
        public int NextSurahId => SurahDetails.Surah.Id < 114 ? SurahDetails.Surah.Id + 1 : 114;
        public int PrevSurahId => SurahDetails.Surah.Id > 1 ? SurahDetails.Surah.Id - 1 : 1;
        public bool IsFirstSurah => SurahDetails.Surah.Id == 1;
        public bool IsLastSurah => SurahDetails.Surah.Id == 114;
        public string AudioUrl { get; set; }

        // قاموس التفسير
        public Dictionary<string, string> TafsirDict { get; set; } = new();

        public List<Reciter> Reciters { get; set; } = new()
        {
            new Reciter(7, "مشاري راشد العفاسي"),
            new Reciter(1, "عبد الباسط عبد الصمد مجود"),
            new Reciter(2, "عبدالباسط عبدالصمد مرتل"),
            new Reciter(12, "محمود خليل الحصري المصحف المعلم"),
            new Reciter(6, "محمود خليل الحصري مرتل"),
            new Reciter(9, "محمد صديق المنشاوي مرتل"),
            new Reciter(8, "محمد صديق المنشاوي مجود"),
            new Reciter(3, "عبدالرحمن السديس"),
        };

        public record Reciter(int Id, string Name);

        public async Task OnGetAsync(int Id)
        {
            var client = _httpClientFactory.CreateClient();

            if (!_cache.TryGetValue($"surah_{Id}", out SurahDetails cachedSurah))
            {
                try
                {
                    var response = await client.GetAsync($"https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number={Id}");
                    if (response.IsSuccessStatusCode)
                    {
                        var content = await response.Content.ReadAsStringAsync();
                        cachedSurah = JsonSerializer.Deserialize<SurahDetails>(content, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                        if (cachedSurah != null) _cache.Set($"surah_{Id}", cachedSurah, TimeSpan.FromDays(1));
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning($"Offline or API Error (Verses): {ex.Message}");
                }
            }

            if (cachedSurah == null)
            {
                cachedSurah = new SurahDetails
                {
                    Verses = new List<Verse>() 
                };
            }

            if (cachedSurah.Surah == null)
            {
                if (_cache.TryGetValue("surahs", out List<SurahDTO> chapters))
                {
                    cachedSurah.Surah = chapters.FirstOrDefault(c => c.Id == Id);
                }

                if (cachedSurah.Surah == null)
                {
                    cachedSurah.Surah = new SurahDTO(
                        Id,                       // Id 
                        "makkah",               // Revelation_Place
                        0,                       // Revelation_Order
                        false,                   // Bismillah_Pre
                        "غير متصل بالشبكة",     // Name_Simple
                        "غير متصل بالشبكة",     // Name_Complex
                        "غير متصل بالشبكة",     // Name_Arabic
                        0,                       // Verses_Count
                        new List<int>(),         // Pages
                        new Translation(string.Empty, string.Empty) // TranslatedName
                    );
                }
            }

            SurahDetails = cachedSurah;

            
            if (!_cache.TryGetValue($"tafsir_{Id}", out Dictionary<string, string> cachedTafsir))
            {
                try
                {
                    var tafsirResponse = await client.GetAsync($"https://api.alquran.cloud/v1/surah/{Id}/ar.muyassar");
                    if (tafsirResponse.IsSuccessStatusCode)
                    {
                        var tContent = await tafsirResponse.Content.ReadAsStringAsync();
                        using var doc = JsonDocument.Parse(tContent);

                        cachedTafsir = new Dictionary<string, string>();
                        var ayahs = doc.RootElement.GetProperty("data").GetProperty("ayahs").EnumerateArray();

                        foreach (var ayah in ayahs)
                        {
                            string verseNum = ayah.GetProperty("numberInSurah").GetInt32().ToString();
                            string text = ayah.GetProperty("text").GetString();
                            cachedTafsir[verseNum] = text;
                        }
                        _cache.Set($"tafsir_{Id}", cachedTafsir, TimeSpan.FromDays(30));
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning($"Offline or API Error (Tafsir): {ex.Message}");
                }
            }
            TafsirDict = cachedTafsir ?? new Dictionary<string, string>();

            
            try
            {
                var audioResponse = await client.GetAsync($"https://api.quran.com/api/v4/chapter_recitations/7/{Id}");
                if (audioResponse.IsSuccessStatusCode)
                {
                    var audioContent = await audioResponse.Content.ReadAsStringAsync();
                    using var doc = JsonDocument.Parse(audioContent);
                    AudioUrl = doc.RootElement.GetProperty("audio_file").GetProperty("audio_url").GetString();
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning($"Offline or API Error (Audio): {ex.Message}");
                AudioUrl = "";
            }
        }
    }
}