# Этап 1: Сборка React-приложения
FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Этап 2: Раздача собранного приложения через Nginx
FROM nginx:alpine

# Копируем собранное приложение из первого этапа
COPY --from=build /app/dist /usr/share/nginx/html

# Копируем кастомную конфигурацию Nginx для SPA
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]