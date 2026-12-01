"""Small cached public weather preview for the landing page's three sample cities."""
import time
import httpx
from functools import lru_cache

CITIES = {
    'Spiti Valley': (32.25, 78.03),
    'Pondicherry': (11.94, 79.81),
    'Hampi': (15.34, 76.46),
    'Shillong': (25.58, 91.89),
    'Coorg': (12.42, 75.74),
    'Manali': (32.24, 77.19),
    'Goa': (15.50, 73.83),
    'Jaipur': (26.91, 75.79),
    'Alleppey': (9.50, 76.34),
    'Rishikesh': (30.09, 78.27),
    'Udaipur': (24.59, 73.71),
    'Dharamshala': (32.22, 76.32),
}


def weather_label(code) -> str:
    if not isinstance(code, int):
        return "Current conditions"
    if code == 0:
        return "Clear sky"
    if code in (1, 2, 3):
        return "Partly cloudy"
    if code in (45, 48):
        return "Misty"
    if code in (51, 53, 55, 61, 63, 65, 80, 81, 82):
        return "Rain showers"
    if code in (71, 73, 75, 77, 85, 86):
        return "Snowfall"
    if code in (95, 96, 99):
        return "Thunderstorms"
    return "Variable skies"


@lru_cache(maxsize=12)
def _weather(city, bucket):
    lat, lon = CITIES[city]
    try:
        with httpx.Client(timeout=6) as client:
            response = client.get(
                'https://api.open-meteo.com/v1/forecast',
                params={'latitude': lat, 'longitude': lon, 'current': 'temperature_2m,weather_code', 'timezone': 'Asia/Kolkata'},
            )
            response.raise_for_status()
            current = response.json().get('current', {})
        temperature = current.get('temperature_2m')
        if not isinstance(temperature, (int, float)) or not -65 < temperature < 65:
            raise ValueError('Invalid temperature')
        code = current.get('weather_code')
        return {
            'available': True,
            'city': city,
            'temperature': round(temperature),
            'condition': weather_label(code),
            'time': current.get('time'),
            'source': 'Open-Meteo',
        }
    except (httpx.HTTPError, ValueError, TypeError):
        return {'available': False, 'city': city, 'message': 'Weather is temporarily unavailable.', 'source': 'Open-Meteo'}


def destination_weather(city):
    return _weather(city, int(time.time() // 900))
