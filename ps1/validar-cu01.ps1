# Script de validacion manual de T-14 (CU-01) contra el backend real.
# NO es parte de la suite automatizada del repo (ver "Fuera de alcance" en plan.md);
# es una ayuda puntual para completar specs/001-registrar-evento/validacion.md.
# Requiere: backend corriendo (npm run dev) en http://localhost:3000
#           y la base de datos ya creada con `npm run db:setup`.

$base = 'http://localhost:3000'
$total = 0
$fallos = 0

function Invoke-Api {
    param([string]$Method, [string]$Path, [object]$Body)
    $uri = "$base$Path"
    $json = if ($Body) { $Body | ConvertTo-Json -Depth 5 } else { $null }
    try {
        if ($json) {
            $resp = Invoke-WebRequest -Uri $uri -Method $Method -Body $json -ContentType 'application/json' -UseBasicParsing
        } else {
            $resp = Invoke-WebRequest -Uri $uri -Method $Method -UseBasicParsing
        }
        return [pscustomobject]@{ Status = [int]$resp.StatusCode; Body = ($resp.Content | ConvertFrom-Json) }
    } catch {
        $status = $null
        $content = $null
        if ($_.Exception.Response) { try { $status = [int]$_.Exception.Response.StatusCode } catch {} }
        if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
            $content = $_.ErrorDetails.Message
        } elseif ($_.Exception.Response) {
            try {
                $stream = $_.Exception.Response.GetResponseStream()
                $reader = New-Object System.IO.StreamReader($stream)
                $content = $reader.ReadToEnd()
            } catch {}
        }
        $parsed = $null
        if ($content) { try { $parsed = $content | ConvertFrom-Json } catch {} }
        return [pscustomobject]@{ Status = $status; Body = $parsed; Raw = $content }
    }
}

function Verificar {
    param([string]$Nombre, [bool]$Condicion, [string]$Detalle = '')
    $script:total++
    if ($Condicion) {
        Write-Host "[OK]   $Nombre" -ForegroundColor Green
    } else {
        $script:fallos++
        Write-Host "[FAIL] $Nombre -- $Detalle" -ForegroundColor Red
    }
}

Write-Host "`n== Preparacion: fijar reloj a 2026-12-01 10:00 =="
$r = Invoke-Api POST /api/demo/reloj @{ fechaHora = '2026-12-01T10:00' }
Verificar "Reloj fijado a 2026-12-01 10:00" ($r.Status -eq 200 -and $r.Body.fechaHoraBogota -eq '2026-12-01 10:00') "status=$($r.Status) body=$($r.Body | ConvertTo-Json -Compress)"

Write-Host "`n== Escenario 1: varias localidades validas =="
$r1 = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Concierto Sinfónico U. de Caldas'; fecha = '2026-12-15'; horaInicio = '19:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'Platea'; aforo = 100; precioCOP = 30000 }, @{ nombre = 'General'; aforo = 250; precioCOP = 15000 })
}
Verificar "201 Created, estado borrador" ($r1.Status -eq 201 -and $r1.Body.estado -eq 'borrador') "status=$($r1.Status)"
Verificar "conserva las 2 localidades" ($r1.Body.localidades.Count -eq 2) "localidades=$($r1.Body.localidades.Count)"

Write-Host "`n== Escenario 2: una unica localidad valida =="
$r2 = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Conferencia de Patrimonio Cultural'; fecha = '2026-12-18'; horaInicio = '10:00'; lugar = 'Auditorio Tulio Gómez Estrada'
    localidades = @(@{ nombre = 'Única'; aforo = 80; precioCOP = 10000 })
}
Verificar "201 Created, 1 localidad" ($r2.Status -eq 201 -and $r2.Body.localidades.Count -eq 1) "status=$($r2.Status)"

Write-Host "`n== Escenario 3: evento duplicado en nombre/fecha/hora/lugar permitido =="
$rp = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Concierto Sinfónico U. de Caldas'; fecha = '2026-12-15'; horaInicio = '19:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'General'; aforo = 200; precioCOP = 15000 })
}
$rs = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Concierto Sinfónico U. de Caldas'; fecha = '2026-12-15'; horaInicio = '19:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'General'; aforo = 250; precioCOP = 18000 })
}
Verificar "Ambos se crean (201/201)" ($rp.Status -eq 201 -and $rs.Status -eq 201) "status1=$($rp.Status) status2=$($rs.Status)"
Verificar "IDs distintos" ($rp.Body.id -ne $rs.Body.id) "id1=$($rp.Body.id) id2=$($rs.Body.id)"

Write-Host "`n== Escenario 4: nombre vacio =="
$r4 = Invoke-Api POST /api/organizador/eventos @{
    nombre = ''; fecha = '2026-12-15'; horaInicio = '19:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'General'; aforo = 100; precioCOP = 20000 })
}
Verificar "400 Bad Request" ($r4.Status -eq 400) "status=$($r4.Status) mensaje=$($r4.Body.mensaje)"

Write-Host "`n== Escenario 5: sin localidades =="
$r5 = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Obra de Teatro Universitario'; fecha = '2026-12-20'; horaInicio = '18:30'; lugar = 'Galpón de Bellas Artes'
    localidades = @()
}
Verificar "400 por 0 localidades" ($r5.Status -eq 400) "status=$($r5.Status) mensaje=$($r5.Body.mensaje)"

Write-Host "`n== Escenario 6: aforo no positivo =="
$r6 = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Festival de Jazz'; fecha = '2026-12-22'; horaInicio = '20:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'VIP'; aforo = 50; precioCOP = 40000 }, @{ nombre = 'General'; aforo = 0; precioCOP = 20000 })
}
Verificar "400 por aforo no positivo" ($r6.Status -eq 400) "status=$($r6.Status) mensaje=$($r6.Body.mensaje)"

Write-Host "`n== Escenario 7: precio en COP cero y negativo =="
$r7a = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Recital de Guitarra'; fecha = '2026-12-19'; horaInicio = '17:00'; lugar = 'Sala Carlos Pinzón'
    localidades = @(@{ nombre = 'General'; aforo = 60; precioCOP = 0 })
}
$r7b = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Recital de Guitarra'; fecha = '2026-12-19'; horaInicio = '17:00'; lugar = 'Sala Carlos Pinzón'
    localidades = @(@{ nombre = 'General'; aforo = 60; precioCOP = -5000 })
}
Verificar "400 con precio 0" ($r7a.Status -eq 400) "status=$($r7a.Status)"
Verificar "400 con precio negativo" ($r7b.Status -eq 400) "status=$($r7b.Status)"

Write-Host "`n== Escenario 8: nombres de localidad duplicados (case/espacios) =="
$r8 = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Encuentro Coral'; fecha = '2026-12-21'; horaInicio = '18:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'General'; aforo = 100; precioCOP = 15000 }, @{ nombre = '  general  '; aforo = 50; precioCOP = 25000 })
}
Verificar "400 por nombres de localidad duplicados" ($r8.Status -eq 400) "status=$($r8.Status) mensaje=$($r8.Body.mensaje)"

Write-Host "`n== Escenario 9: fecha/hora no posterior a la actual =="
Invoke-Api POST /api/demo/reloj @{ fechaHora = '2026-12-10T18:00' } | Out-Null
$r9a = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Conversatorio de Cine'; fecha = '2026-12-10'; horaInicio = '18:00'; lugar = 'Sala Alterna'
    localidades = @(@{ nombre = 'General'; aforo = 40; precioCOP = 10000 })
}
$r9b = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Conversatorio de Cine'; fecha = '2026-12-09'; horaInicio = '18:00'; lugar = 'Sala Alterna'
    localidades = @(@{ nombre = 'General'; aforo = 40; precioCOP = 10000 })
}
Verificar "400 con misma fecha/hora que el reloj (no estrictamente posterior)" ($r9a.Status -eq 400) "status=$($r9a.Status)"
Verificar "400 con fecha anterior" ($r9b.Status -eq 400) "status=$($r9b.Status)"

Write-Host "`n== Escenario 10 (EAC-03): reloj controlable adelantado sin espera real =="
Invoke-Api POST /api/demo/reloj @{ fechaHora = '2026-12-10T17:00' } | Out-Null
$avance = Invoke-Api POST /api/demo/reloj @{ adelantarMinutos = 65 }
Verificar "Reloj avanzado a 2026-12-10 18:05" ($avance.Status -eq 200 -and $avance.Body.fechaHoraBogota -eq '2026-12-10 18:05') "body=$($avance.Body | ConvertTo-Json -Compress)"
$r10 = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Muestra Escénica'; fecha = '2026-12-10'; horaInicio = '18:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'General'; aforo = 80; precioCOP = 12000 })
}
Verificar "400 inmediatamente tras adelantar el reloj (sin esperar)" ($r10.Status -eq 400) "status=$($r10.Status)"

Write-Host "`n===================="
Write-Host "Total: $total   Fallos: $fallos   OK: $($total - $fallos)"
Write-Host "===================="
