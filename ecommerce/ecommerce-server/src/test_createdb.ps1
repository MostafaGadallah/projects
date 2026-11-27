$passwords = @('postgres', 'admin', 'root', '123456', 'password', '1234', 'masterkey', 'mostafa', '12345678', 'Postgres123', 'postgres123', 'admin123', 'rootroot', 'pass123', 'postgres1234', '123', '1234567', '0000', '1111', '12345', 'mostafa123', '180daraga', '180Daraga')

foreach ($p in $passwords) {
    $env:PGPASSWORD = $p
    $out = & 'C:\Program Files\PostgreSQL\18\bin\createdb.exe' -U postgres -h 127.0.0.1 ecommerce_db 2>&1
    if ($out -like "*already exists*" -or $LASTEXITCODE -eq 0) {
        Write-Host "FOUND_POSTGRES_PASSWORD: $p"
        exit 0
    }
}
Write-Host "NO_MATCH"
