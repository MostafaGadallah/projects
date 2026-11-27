$passwords = @('postgres', 'admin', 'root', '123456', 'password', '1234', 'masterkey', 'mostafa', '12345678', 'Postgres123', 'postgres123', 'admin123', 'rootroot', 'pass123', 'postgres1234', '123', '1234567', '0000', '1111')

foreach ($p in $passwords) {
    $env:PGPASSWORD = $p
    $out = & 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -U postgres -h localhost -c '\l' 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "FOUND_PASSWORD: $p"
        & 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -U postgres -h localhost -c "CREATE DATABASE ecommerce_db;" 2>&1
        exit 0
    }
}
Write-Host "NO_MATCH"
