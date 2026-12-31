@echo off
chcp 65001 >nul
title Dai Chien Meme - Online PK Server
cd /d "%~dp0"
echo Dang khoi dong may chu PK Online (Node.js)...
echo.
node server/server.js
echo.
pause
