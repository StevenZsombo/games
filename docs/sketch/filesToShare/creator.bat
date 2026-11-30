@echo off
cd /d "%~dp0"
if exist index.html del /f index.html
(
echo ^<!DOCTYPE html^>
echo ^<meta charset="utf-8"^>
echo ^<html^>^<body^>
for /f "delims=" %%f in ('dir /b /a-d ^| findstr /v /i /e /c:".bat" /c:"index.html"') do echo ^<a href="%%f"^>%%f^</a^>^<br^>
echo ^</body^>^</html^>
) > index.html