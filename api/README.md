# api

Stores stations and joins the modules into one service. **Owner: Prayag.**

It does no calculations. Anything worth testing belongs in a module.

```bash
pip install -e contracts -e engine -e vision -e advisor -e "api[dev]"
pytest api
uvicorn shifttwin_api.main:app --port 8000 --reload
```

Data goes to a local SQLite file. Set `DATABASE_URL` to use PostgreSQL, and
install the driver with `pip install -e "api[postgres]"`.

There are no user accounts yet. Anyone who can reach the API can edit stations,
so put only demo data on a public server.
