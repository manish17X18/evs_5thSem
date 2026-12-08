/**
 * Fetches real-world regional Air Quality (PM2.5, PM10, CO) and Weather
 * (temperature_2m, relative_humidity_2m, is_day) from the free Open-Meteo APIs
 * (no API key required). Falls back gracefully if offline or unreachable.
 */
const DEFAULT_LAT = Number(process.env.AIR_API_LAT) || 12.9716; // Bengaluru
const DEFAULT_LON = Number(process.env.AIR_API_LON) || 77.5946;
const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export class AirQualityService {
  constructor() {
    this.latitude = DEFAULT_LAT;
    this.longitude = DEFAULT_LON;
    this.latest = {
      provider: 'Open-Meteo API',
      status: 'initializing',
      pm25: null,
      pm10: null,
      carbonMonoxide: null,
      temperatureC: null,
      humidityPct: null,
      isDay: null,
      fetchedAt: null,
      error: null,
    };
    this.timer = null;
  }

  async fetchNow() {
    const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${this.latitude}&longitude=${this.longitude}&current=pm10,pm2_5,carbon_monoxide`;
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${this.latitude}&longitude=${this.longitude}&current=temperature_2m,relative_humidity_2m,is_day`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const [airRes, weatherRes] = await Promise.all([
        fetch(airUrl, { signal: controller.signal }),
        fetch(weatherUrl, { signal: controller.signal }),
      ]);
      clearTimeout(timeout);

      if (!airRes.ok) throw new Error(`Air API HTTP ${airRes.status}`);
      const airData = await airRes.json();
      const airCur = airData?.current;
      if (!airCur || !Number.isFinite(airCur.pm2_5) || !Number.isFinite(airCur.pm10)) {
        throw new Error('Missing pm2_5 or pm10 in Open-Meteo response');
      }

      let temperatureC = this.latest.temperatureC;
      let humidityPct = this.latest.humidityPct;
      let isDay = this.latest.isDay;
      if (weatherRes.ok) {
        const wData = await weatherRes.json();
        const wCur = wData?.current;
        if (wCur && Number.isFinite(wCur.temperature_2m)) {
          temperatureC = Math.round(wCur.temperature_2m * 10) / 10;
          humidityPct = Number.isFinite(wCur.relative_humidity_2m)
            ? Math.round(wCur.relative_humidity_2m)
            : null;
          isDay = wCur.is_day === 1;
        }
      }

      this.latest = {
        provider: 'Open-Meteo API',
        status: 'live',
        latitude: this.latitude,
        longitude: this.longitude,
        pm25: Math.round(airCur.pm2_5 * 10) / 10,
        pm10: Math.round(airCur.pm10 * 10) / 10,
        carbonMonoxide: Number.isFinite(airCur.carbon_monoxide)
          ? Math.round(airCur.carbon_monoxide)
          : null,
        temperatureC,
        humidityPct,
        isDay,
        fetchedAt: new Date().toISOString(),
        error: null,
      };
      console.log(
        `[Open-Meteo] Live Sync: PM2.5=${this.latest.pm25} µg/m³, PM10=${this.latest.pm10} µg/m³, Temp=${this.latest.temperatureC}°C`
      );
    } catch (err) {
      this.latest = {
        ...this.latest,
        status: this.latest.pm25 !== null ? 'live' : 'fallback',
        error: err.message || 'Fetch failed',
      };
      console.warn(`[Open-Meteo] Fetch warning: ${this.latest.error}`);
    }
    return this.getLatest();
  }

  startPolling() {
    this.fetchNow();
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.fetchNow(), POLL_INTERVAL_MS);
  }

  getLatest() {
    return { ...this.latest };
  }
}
