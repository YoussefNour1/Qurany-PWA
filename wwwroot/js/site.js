// ==========================================
// 1. المتغيرات والدوال العامة 
// ==========================================
var playlist = [];
var currentVerseIndex = 0;
var clickTimer = null;
var lastClickedVerse = null;

// دالة مساعدة لتنظيف مسار الصوت (بتحل كل مشاكل الـ API)
function getSmartAudioUrl(rawUrl) {
    if (rawUrl.startsWith("//")) return "https:" + rawUrl;
    if (rawUrl.startsWith("http")) return rawUrl;
    return "https://verses.quran.com/" + rawUrl;
}

// دالة إظهار التفسير
window.showTafsir = function (verseId) {
    if (!window.quranConfig) return;

    if (clickTimer !== null) {
        clearTimeout(clickTimer);
        clickTimer = null;
    }

    const tafsirData = window.quranConfig.tafsirData;
    const text = tafsirData[verseId] || "عذراً، التفسير غير متوفر لهذه الآية حالياً.";
    document.getElementById('tafsirText').innerText = text;

    var tafsirModal = new bootstrap.Modal(document.getElementById('tafsirModal'));
    tafsirModal.show();
};

// دالة جلب قائمة الصوتيات مع ترتيب الآيات إجبارياً
window.loadPlaylist = async function (reciterId) {
    if (!window.quranConfig) return;
    const currentSurahId = window.quranConfig.currentSurahId;
    try {
        const response = await fetch(`https://api.quran.com/api/v4/recitations/${reciterId}/by_chapter/${currentSurahId}?per_page=300`);
        const data = await response.json();
        if (data.audio_files) {
            playlist = data.audio_files.sort((a, b) => {
                const verseA = parseInt(a.verse_key.split(':')[1]);
                const verseB = parseInt(b.verse_key.split(':')[1]);
                return verseA - verseB;
            });
        }
    } catch (e) { console.error("Error loading playlist", e); }
};

// دالة تشغيل الصوت برقم الآية
window.playVerseByIndex = function (index) {
    if (!window.quranConfig) return;
    const audioPlayer = document.getElementById('main-audio');

    if (index >= 0 && index < playlist.length) {
        currentVerseIndex = index;

        // استخدام الدالة الذكية هنا
        audioPlayer.src = getSmartAudioUrl(playlist[index].url);
        audioPlayer.play().catch(e => console.log("في انتظار ضغطة المستخدم"));

        const verseNum = playlist[index].verse_key.split(':')[1];
        window.applyHighlight(verseNum, true);
        localStorage.setItem('lastVerse_' + window.quranConfig.currentSurahId, verseNum);

        const percentage = ((index + 1) / playlist.length) * 100;
        document.getElementById('surahProgressBar').style.width = percentage + '%';
        document.getElementById('verseProgressText').innerText = "الآية " + (index + 1);
    }
};

// الدالة الذكية للتعامل مع الضغطة الواحدة والضغطتين
window.handleVerseClick = function (verseId) {
    if (!window.quranConfig) return;

    if (clickTimer !== null && lastClickedVerse === verseId) {
        clearTimeout(clickTimer);
        clickTimer = null;
        lastClickedVerse = null;
        window.showTafsir(verseId);
        return;
    }

    if (clickTimer !== null) {
        clearTimeout(clickTimer);
    }

    lastClickedVerse = verseId;

    clickTimer = setTimeout(() => {
        const index = playlist.findIndex(v => v.verse_key === `${window.quranConfig.currentSurahId}:${verseId}`);
        if (index !== -1) {
            window.playVerseByIndex(index);
        }

        clickTimer = null;
        lastClickedVerse = null;
    }, 300);
};

// دالة التلوين
window.applyHighlight = function (verseId, autoScroll = false) {
    const target = document.getElementById('verse-' + verseId);
    if (target && !target.classList.contains('active-verse')) {
        document.querySelectorAll('.quran-verse').forEach(v => v.classList.remove('active-verse'));
        target.classList.add('active-verse');

        if (autoScroll) {
            const rect = target.getBoundingClientRect();
            if (rect.top < 100 || rect.bottom > window.innerHeight - 100) {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }
};

// أزرار التحكم
window.togglePlayPause = function () {
    const audioPlayer = document.getElementById('main-audio');
    if (!audioPlayer) return;

    if (audioPlayer.paused) {
        if (!audioPlayer.src || audioPlayer.src === window.location.href) {
            if (playlist.length > 0) window.playVerseByIndex(currentVerseIndex);
        } else {
            audioPlayer.play();
        }
    } else {
        audioPlayer.pause();
    }
};

window.seekVerse = function (event) {
    if (playlist.length === 0) return;
    const container = document.getElementById('progressContainer');
    const rect = container.getBoundingClientRect();

    const clickXFromRight = rect.right - event.clientX;
    let percentage = clickXFromRight / rect.width;

    if (percentage < 0) percentage = 0;
    if (percentage > 1) percentage = 1;

    const targetIndex = Math.floor(percentage * playlist.length);
    if (targetIndex >= 0 && targetIndex < playlist.length) {
        window.playVerseByIndex(targetIndex);
    }
};

window.scrollToVerse = function () {
    if (!window.quranConfig) return;
    const savedV = localStorage.getItem('lastVerse_' + window.quranConfig.currentSurahId);
    if (savedV) {
        document.getElementById('continueVerseArea').classList.add('d-none');
        const index = playlist.findIndex(v => v.verse_key === `${window.quranConfig.currentSurahId}:${savedV}`);
        if (index !== -1) {
            window.playVerseByIndex(index);
        }
    }
};

window.dismissVerseHint = function () {
    if (!window.quranConfig) return;
    const currentSurahId = window.quranConfig.currentSurahId;
    const audioPlayer = document.getElementById('main-audio');

    localStorage.removeItem('lastVerse_' + currentSurahId);
    document.getElementById('continueVerseArea').classList.add('d-none');
    document.querySelectorAll('.quran-verse').forEach(v => v.classList.remove('active-verse'));

    if (playlist.length > 0) {
        currentVerseIndex = 0;
        // استخدام الدالة الذكية هنا
        audioPlayer.src = getSmartAudioUrl(playlist[0].url);
        document.getElementById('surahProgressBar').style.width = '0%';
        document.getElementById('verseProgressText').innerText = "الآية 1";
        document.getElementById('playIcon').classList.remove('d-none');
        document.getElementById('pauseIcon').classList.add('d-none');
    }
};

// ==========================================
// 2. تفعيل الأحداث بعد تحميل الصفحة
// ==========================================
document.addEventListener("DOMContentLoaded", async function () {
    if (window.quranConfig) {
        const currentSurahId = window.quranConfig.currentSurahId;
        const surahName = window.quranConfig.surahName;

        localStorage.setItem('lastReadId', currentSurahId);
        localStorage.setItem('lastReadName', surahName);

        const audioPlayer = document.getElementById('main-audio');
        const reciterSelect = document.getElementById('reciterSelect');

        if (audioPlayer) {
            audioPlayer.addEventListener('play', () => {
                document.getElementById('playIcon').classList.add('d-none');
                document.getElementById('pauseIcon').classList.remove('d-none');
                if (playlist.length > 0) {
                    const verseNum = playlist[currentVerseIndex].verse_key.split(':')[1];
                    window.applyHighlight(verseNum, true);
                }
            });

            audioPlayer.addEventListener('pause', () => {
                document.getElementById('playIcon').classList.remove('d-none');
                document.getElementById('pauseIcon').classList.add('d-none');
            });

            audioPlayer.addEventListener('ended', function () {
                if (currentVerseIndex + 1 < playlist.length) {
                    window.playVerseByIndex(currentVerseIndex + 1);
                } else {
                    document.querySelectorAll('.quran-verse').forEach(v => v.classList.remove('active-verse'));
                    currentVerseIndex = 0;
                    // استخدام الدالة الذكية هنا بعد انتهاء السورة
                    audioPlayer.src = getSmartAudioUrl(playlist[0].url);
                    document.getElementById('surahProgressBar').style.width = '0%';
                    document.getElementById('verseProgressText').innerText = "الآية 1";
                    document.getElementById('playIcon').classList.remove('d-none');
                    document.getElementById('pauseIcon').classList.add('d-none');
                }
            });
        }

        if (reciterSelect) {
            reciterSelect.addEventListener('change', async function () {
                const rId = this.value;
                localStorage.setItem('selectedReciter', rId);
                audioPlayer.pause();
                await window.loadPlaylist(rId);

                if (playlist.length > 0) {
                    window.playVerseByIndex(currentVerseIndex);
                }
            });

            const savedReciter = localStorage.getItem('selectedReciter') || reciterSelect.value;
            reciterSelect.value = savedReciter;

            await window.loadPlaylist(savedReciter);

            const savedV = localStorage.getItem('lastVerse_' + currentSurahId);
            if (savedV && document.getElementById('continueVerseArea')) {
                document.getElementById('continueVerseArea').classList.remove('d-none');
                document.getElementById('verseNumberHint').innerText = savedV;

                const index = playlist.findIndex(v => v.verse_key === `${currentSurahId}:${savedV}`);
                if (index !== -1) {
                    currentVerseIndex = index;
                    // استخدام الدالة الذكية هنا
                    audioPlayer.src = getSmartAudioUrl(playlist[index].url);

                    const percentage = ((index + 1) / playlist.length) * 100;
                    document.getElementById('surahProgressBar').style.width = percentage + '%';
                    document.getElementById('verseProgressText').innerText = "الآية " + (index + 1);
                }
            } else if (playlist.length > 0 && audioPlayer) {
                // استخدام الدالة الذكية هنا
                audioPlayer.src = getSmartAudioUrl(playlist[0].url);
            }
        }
    }

    const lastId = localStorage.getItem('lastReadId');
    const lastName = localStorage.getItem('lastReadName');
    const continueArea = document.getElementById('continueReadingArea');

    if (lastId && lastName && continueArea) {
        continueArea.classList.remove('d-none');
        const lastSurahEl = document.getElementById('lastSurahName');
        if (lastSurahEl) lastSurahEl.innerText = "سورة " + lastName;

        const contBtn = document.getElementById('continueBtn');
        if (contBtn) contBtn.href = "/Surah/" + lastId;
    }

    const surahSearchInput = document.getElementById('surahSearch');
    if (surahSearchInput) {
        surahSearchInput.addEventListener('input', function (e) {
            const term = e.target.value.toLowerCase().trim();
            const cards = document.querySelectorAll('.surah-card-container');

            cards.forEach(card => {
                const surahName = card.querySelector('.card-title').innerText.toLowerCase();
                const surahId = card.querySelector('.badge').innerText;

                if (surahName.includes(term) || surahId.includes(term)) {
                    card.style.display = 'block';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    }
});