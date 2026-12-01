@echo off
chcp 65001 >nul
set /p IP=Введите публичный IP виртуальной машины: 
set /p KEY=Введите полный путь к приватному ключу (.pem): 
echo.
echo Копирую файлы на сервер...
scp -i "%KEY%" -r "%~dp0." ubuntu@%IP%:~/site
echo.
echo Готово. Теперь подключитесь по SSH и выполните:
echo   cd ~/site
echo   npm start
echo.
pause
