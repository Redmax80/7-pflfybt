import requests
from flask import Flask, Response

app = Flask(__name__)
CAT_API_URL = "https://api.thecatapi.com/v1/images/search"


@app.get("/cat_get")
def get_cat():
    try:
        response = requests.get(CAT_API_URL, timeout=(2, 4))
        response.raise_for_status()
        cat_url = response.json()[0]["url"]
        if not isinstance(cat_url, str) or not cat_url.startswith("https://"):
            raise ValueError("Invalid cat image URL")
    except (requests.RequestException, IndexError, KeyError, TypeError, ValueError):
        app.logger.exception("Could not get an image from The Cat API")
        return Response("Could not get an image from The Cat API", status=502, mimetype="text/plain")

    return Response(cat_url, mimetype="text/plain")
