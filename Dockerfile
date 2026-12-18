FROM node:24-slim AS web
WORKDIR /web
COPY frontend/ .
RUN npm ci && npm run build
FROM python:3.13-slim
WORKDIR /app
RUN apt-get update && apt-get install -y libgomp1 && mkdir database
COPY backend/ backend/
RUN pip install -r backend/lock.txt
COPY machine_learning/train.py machine_learning/
COPY datasets/raw/Placement_Data_Full_Class.csv datasets/raw/
RUN mkdir documentation && python machine_learning/train.py
COPY --from=web /web/dist frontend/dist
CMD ["python","-m","uvicorn","backend.app.main:app","--host","0.0.0.0","--port","8081"]
