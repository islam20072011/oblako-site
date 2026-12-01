FROM node:20-alpine

WORKDIR /app

COPY package.json server.js index.html style.css app.js ./
RUN mkdir -p /app/data

ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
