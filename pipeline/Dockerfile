FROM python:3.12-slim

WORKDIR /app

# System deps for pandas/openpyxl (lxml, etc.)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Install Python deps first (cached unless requirements.txt changes)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the full project
COPY config.py export.py fetch_players.py storage.py ./
COPY api/ ./api/
COPY analytics/ ./analytics/

# Create dirs that are normally gitignored
RUN mkdir -p database exports/reports output

# Entrypoint: run export then analytics, copy the auction board JSON to
# exports/reports so the dashboard can serve it as a static file
CMD ["sh", "-c", "\
  echo '=== Running export.py ===' && \
  python export.py && \
  echo '=== Fetching live ESPN player pool ===' && \
  python fetch_players.py && \
  echo '=== Running analytics ===' && \
  cd analytics && python run_all.py && \
  echo '=== Pipeline complete ===' \
"]
