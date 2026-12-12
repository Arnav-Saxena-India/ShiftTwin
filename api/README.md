# api

Stores stations and joins the modules into one service. **Owner: Arnab.**

It does no calculations. Anything worth testing belongs in a module.

```bash
pip install -e contracts -e engine -e vision -e advisor -e "api[dev]"
pytest api
uvicorn shifttwin_api.main:app --port 8000 --reload
```

## Tasks

The routes and the database already work. What is left:

| # | Task | Done when |
|---|---|---|
| 1 | Put the API online with PostgreSQL | `/health` answers from a public address |
| 2 | Put `web/` online, with `NEXT_PUBLIC_API_URL` set to that address | The site opens on a phone and saves a station |
| 3 | Allow the site's address in `WEB_ORIGINS` | The browser shows no CORS errors |
| 4 | Let people reset the demo to its three sample stations | One command or button does it |

Please don't change how the website looks. Its design is final.

## Settings

Data goes to a local SQLite file. Set `DATABASE_URL` to use PostgreSQL, and
install the driver with `pip install -e "api[postgres]"`.

There are no user accounts yet. Anyone who can reach the API can edit stations,
so put only demo data on a public server.
