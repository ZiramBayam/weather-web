(() => {
  const els = {
    cityInput: document.getElementById("cityInput"),
    searchBtn: document.getElementById("searchBtn"),
    locateBtn: document.getElementById("locateBtn"),
    loading: document.getElementById("loading"),
    updateTime: document.getElementById("updateTime"),
    errorBox: document.getElementById("errorBox"),
    currentCity: document.getElementById("currentCity"),
    currentTemp: document.getElementById("currentTemp"),
    currentDesc: document.getElementById("currentDesc"),
    currentMeta: document.getElementById("currentMeta"),
    currentIcon: document.getElementById("currentIcon"),
    statHumidity: document.getElementById("statHumidity"),
    statWind: document.getElementById("statWind"),
    statFeels: document.getElementById("statFeels"),
  };

  // REQUIRED: set your OpenWeatherMap API key
  const HARDCODED_OWM_API_KEY = "2139fa4288681b092007847cfbb7aac0";

  function setLoading(isLoading) {
    if (!els.loading) return;
    els.loading.classList.toggle("active", !!isLoading);
  }

  function setError(msg) {
    if (!els.errorBox) return;
    if (!msg) {
      els.errorBox.style.display = "none";
      els.errorBox.textContent = "";
    } else {
      els.errorBox.style.display = "block";
      els.errorBox.textContent = msg;
    }
  }

  function formatTempC(t) {
    if (typeof t !== "number" || Number.isNaN(t)) return "—";
    return `${Math.round(t)}°C`;
  }

  function windLabel(ms) {
    const v = typeof ms === "number" ? ms : 0;
    return `${Math.round(v)} m/s`;
  }

  function iconUrl(code) {
    if (!code) return "";
    return `https://openweathermap.org/img/wn/${code}@2x.png`;
  }

  async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
    }
    return res.json();
  }

  async function getCurrentByCity(city, key) {
    const base = "https://api.openweathermap.org/data/2.5";
    const q = encodeURIComponent(city);
    const url = `${base}/weather?q=${q}&units=metric&appid=${key}`;
    return fetchJson(url);
  }

  async function getCurrentByCoords(lat, lon, key) {
    const base = "https://api.openweathermap.org/data/2.5";
    const url = `${base}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${key}`;
    return fetchJson(url);
  }

  function renderCurrent(cur) {
    const name = `${cur.name || ""}${
      cur.sys?.country ? ", " + cur.sys.country : ""
    }`.trim();
    els.currentCity.textContent = name || "—";
    els.currentTemp.textContent = formatTempC(cur.main?.temp);
    els.currentDesc.textContent = cur.weather?.[0]?.description || "—";
    const icon = cur.weather?.[0]?.icon;
    els.currentIcon.innerHTML = icon
      ? `<img alt="icon" src="${iconUrl(icon)}" />`
      : "";
    els.statHumidity.textContent = `${Math.round(cur.main?.humidity ?? 0)}%`;
    const windSpeed = cur.wind?.speed ?? 0;
    els.statWind.textContent = windLabel(windSpeed);
    els.statFeels.textContent = formatTempC(cur.main?.feels_like);
    const sunrise = cur.sys?.sunrise;
    const sunset = cur.sys?.sunset;
    const parts = [];
    if (sunrise)
      parts.push(
        `Sunrise ${new Date(sunrise * 1000).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`
      );
    if (sunset)
      parts.push(
        `Sunset ${new Date(sunset * 1000).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`
      );
    els.currentMeta.textContent = parts.join(" · ");
  }

  function setUpdatedNow() {
    const d = new Date();
    els.updateTime.textContent = `Updated ${d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }

  async function runCity(city) {
    if (!HARDCODED_OWM_API_KEY) throw new Error("API key required");
    setError("");
    setLoading(true);
    try {
      const current = await getCurrentByCity(city, HARDCODED_OWM_API_KEY);
      renderCurrent(current);
      setUpdatedNow();
    } finally {
      setLoading(false);
    }
  }

  async function runCoords(lat, lon) {
    if (!HARDCODED_OWM_API_KEY) throw new Error("API key required");
    setError("");
    setLoading(true);
    try {
      const current = await getCurrentByCoords(lat, lon, HARDCODED_OWM_API_KEY);
      const cityName = current.name || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
      if (els.cityInput) els.cityInput.value = cityName;
      renderCurrent(current);
      setUpdatedNow();
    } finally {
      setLoading(false);
    }
  }

  function init() {
    els.searchBtn.addEventListener("click", async () => {
      const city = (els.cityInput.value || "").trim();
      if (!city) return;
      try {
        await runCity(city);
      } catch (e) {
        setError(e?.message || "Failed to load weather.");
      }
    });
    els.cityInput.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") {
        const city = (els.cityInput.value || "").trim();
        if (!city) return;
        try {
          await runCity(city);
        } catch (e2) {
          setError(e2?.message || "Failed to load weather.");
        }
      }
    });
    els.locateBtn.addEventListener("click", () => {
      if (!navigator.geolocation) {
        setError("Geolocation not supported");
        return;
      }
      setError("");
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          runCoords(pos.coords.latitude, pos.coords.longitude).catch(() =>
            setError("Failed to load geolocated weather.")
          ),
        () => setError("Failed to get location permission."),
        { enableHighAccuracy: true, maximumAge: 60000, timeout: 10000 }
      );
    });

    // Try geolocation once on load (optional)
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          runCoords(pos.coords.latitude, pos.coords.longitude).catch(() => {}),
        () => {}
      );
    }
  }

  init();
})();
