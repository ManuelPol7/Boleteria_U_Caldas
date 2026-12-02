# Script de validacion manual de T-07 (CU-02: Publicar evento) contra el backend real y PostgreSQL local.
# NO es parte de una suite automatizada de pruebas (ver RT-08 / DT-04 y "Fuera de alcance" en plan.md);
# es una ayuda puntual reproducible para evidenciar specs/002-publicar-evento/validacion.md.
# Requiere: backend corriendo (npm run dev) en http://localhost:3000 con MODO_RELOJ=controlable
#           y la base de datos PostgreSQL creada con `npm run db:setup`.

param(
    [string]$BaseUrl = 'http://localhost:3000'
)

$ErrorActionPreference = 'Stop'
$base = $BaseUrl.TrimEnd('/')
$total = 0
$fallos = 0

function Invoke-Api {
    param([string]$Method, [string]$Path, [object]$Body)
    $uri = "$base$Path"
    $json = if ($null -ne $Body) { $Body | ConvertTo-Json -Depth 5 } elseif ($Method -eq 'POST') { '{}' } else { $null }
    try {
        if ($null -ne $json) {
            $resp = Invoke-WebRequest -Uri $uri -Method $Method -Body ([System.Text.Encoding]::UTF8.GetBytes($json)) -ContentType 'application/json; charset=utf-8' -UseBasicParsing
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
                $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
                $content = $reader.ReadToEnd()
            } catch {}
        }
        $parsed = $null
        if ($content) { try { $parsed = $content | ConvertFrom-Json } catch {} }
        return [pscustomobject]@{ Status = $status; Body = $parsed; Raw = $content }
    }
}

function Invoke-SqlJson {
    param([string]$ScriptNode)
    $salida = $ScriptNode | node --env-file-if-exists=.env -
    if ($LASTEXITCODE -ne 0) {
        throw "Error ejecutando consulta de verificacion en PostgreSQL."
    }
    return ($salida | ConvertFrom-Json)
}

function Consultar-EventoBD {
    param([int]$EventoId)
    $js = @"
const { Pool } = require('pg');
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const ev = await pool.query('SELECT id, nombre, fecha, hora_inicio, lugar, estado FROM eventos WHERE id = `$1', [$EventoId]);
    const loc = await pool.query('SELECT id, nombre, aforo, precio_cop FROM localidades WHERE evento_id = `$1 ORDER BY id ASC', [$EventoId]);
    console.log(JSON.stringify({ evento: ev.rows[0] || null, localidades: loc.rows }));
  } finally {
    await pool.end();
  }
})();
"@
    return Invoke-SqlJson $js
}

function Insertar-EventoCanceladoSemilla {
    $js = @"
const { Pool } = require('pg');
(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ev = await client.query(
      "INSERT INTO eventos (nombre, fecha, hora_inicio, lugar, estado) VALUES ('Festival de Jazz', '2026-12-22', '20:00', 'Teatro 8 de Junio', 'cancelado') RETURNING id, estado"
    );
    await client.query(
      "INSERT INTO localidades (evento_id, nombre, aforo, precio_cop) VALUES (`$1, 'General', 120, 20000)",
      [ev.rows[0].id]
    );
    await client.query('COMMIT');
    console.log(JSON.stringify(ev.rows[0]));
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
})();
"@
    return Invoke-SqlJson $js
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

Write-Host "`n== Preparacion: fijar reloj controlable a 2026-12-01 10:00 =="
$reloj = Invoke-Api POST /api/demo/reloj @{ fechaHora = '2026-12-01T10:00' }
Verificar "Reloj fijado a 2026-12-01 10:00" ($reloj.Status -eq 200 -and $reloj.Body.fechaHoraBogota -eq '2026-12-01 10:00') "status=$($reloj.Status)"

Write-Host "`n== Escenario 1: Publicar un evento en estado borrador con fecha y hora de inicio vigentes =="
$borrador1 = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Concierto Sinfónico U. de Caldas'; fecha = '2026-12-15'; horaInicio = '19:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(
        @{ nombre = 'Platea'; aforo = 100; precioCOP = 30000 },
        @{ nombre = 'General'; aforo = 250; precioCOP = 15000 }
    )
}
$idConcierto = [int]$borrador1.Body.id
$idPlateaOrig = [int]$borrador1.Body.localidades[0].id
$idGeneralOrig = [int]$borrador1.Body.localidades[1].id
Verificar "Evento creado en borrador (#$idConcierto)" ($borrador1.Status -eq 201 -and $borrador1.Body.estado -eq 'borrador') "status=$($borrador1.Status)"

$pub1 = Invoke-Api POST "/api/organizador/eventos/$idConcierto/publicar"
Verificar "200 OK y cambio de estado a publicado" ($pub1.Status -eq 200 -and $pub1.Body.estado -eq 'publicado') "status=$($pub1.Status) estado=$($pub1.Body.estado)"
Verificar "Respuesta conserva exactamente Platea (100, 30000) y General (250, 15000)" (
    $pub1.Body.localidades.Count -eq 2 -and
    $pub1.Body.localidades[0].nombre -eq 'Platea' -and $pub1.Body.localidades[0].aforo -eq 100 -and $pub1.Body.localidades[0].precioCOP -eq 30000 -and
    $pub1.Body.localidades[1].nombre -eq 'General' -and $pub1.Body.localidades[1].aforo -eq 250 -and $pub1.Body.localidades[1].precioCOP -eq 15000
) "localidades=$($pub1.Body.localidades | ConvertTo-Json -Compress)"

$bd1 = Consultar-EventoBD -EventoId $idConcierto
Verificar "Persistencia real en PostgreSQL refleja estado publicado y localidades intactas" (
    $bd1.evento.estado -eq 'publicado' -and
    $bd1.localidades.Count -eq 2 -and
    [int]$bd1.localidades[0].id -eq $idPlateaOrig -and [int]$bd1.localidades[1].id -eq $idGeneralOrig
) "bd=$($bd1 | ConvertTo-Json -Compress)"

Write-Host "`n== Escenario 2: Rechazar la publicacion cuando el evento no existe =="
$noExisteTxt = Invoke-Api POST "/api/organizador/eventos/evt-inexistente-999/publicar"
Verificar "404 Not Found ante identificador evt-inexistente-999" (
    $noExisteTxt.Status -eq 404 -and $noExisteTxt.Body.mensaje -eq 'El evento indicado no existe.'
) "status=$($noExisteTxt.Status) mensaje=$($noExisteTxt.Body.mensaje)"

$noExisteNum = Invoke-Api POST "/api/organizador/eventos/999999/publicar"
Verificar "404 Not Found ante identificador numerico inexistente" (
    $noExisteNum.Status -eq 404 -and $noExisteNum.Body.mensaje -eq 'El evento indicado no existe.'
) "status=$($noExisteNum.Status) mensaje=$($noExisteNum.Body.mensaje)"

$bdIntacto = Consultar-EventoBD -EventoId $idConcierto
Verificar "Ningun otro evento registrado fue alterado" ($bdIntacto.evento.estado -eq 'publicado') "estado=$($bdIntacto.evento.estado)"

Write-Host "`n== Escenario 3: Rechazar la publicacion de un evento que ya esta publicado =="
$rePub = Invoke-Api POST "/api/organizador/eventos/$idConcierto/publicar"
Verificar "409 Conflict informando que solo se pueden publicar eventos en borrador" (
    $rePub.Status -eq 409 -and $rePub.Body.mensaje -eq 'Solo se pueden publicar eventos en estado "borrador".'
) "status=$($rePub.Status) mensaje=$($rePub.Body.mensaje)"
$bd3 = Consultar-EventoBD -EventoId $idConcierto
Verificar "Evento permanece publicado con sus localidades intactas en PostgreSQL" (
    $bd3.evento.estado -eq 'publicado' -and $bd3.localidades.Count -eq 2
) "bd=$($bd3 | ConvertTo-Json -Compress)"

Write-Host "`n== Escenario 4: Rechazar la publicacion de un evento cancelado =="
$semillaCancelado = Insertar-EventoCanceladoSemilla
$idCancelado = [int]$semillaCancelado.id
$pubCancelado = Invoke-Api POST "/api/organizador/eventos/$idCancelado/publicar"
Verificar "409 Conflict informando que un evento en estado cancelado no puede publicarse" (
    $pubCancelado.Status -eq 409 -and $pubCancelado.Body.mensaje -eq 'Un evento en estado "cancelado" no puede publicarse.'
) "status=$($pubCancelado.Status) mensaje=$($pubCancelado.Body.mensaje)"
$bd4 = Consultar-EventoBD -EventoId $idCancelado
Verificar "Evento permanece en estado cancelado en PostgreSQL" ($bd4.evento.estado -eq 'cancelado') "estado=$($bd4.evento.estado)"

Write-Host "`n== Escenario 5: Garantizar que las localidades no se modifican tras publicar el evento =="
$intentoPut = Invoke-Api PUT "/api/organizador/eventos/$idConcierto/localidades" @{
    localidades = @(@{ nombre = 'Platea'; aforo = 500; precioCOP = 5000 })
}
$intentoPatch = Invoke-Api PATCH "/api/organizador/eventos/$idConcierto" @{
    localidades = @(@{ nombre = 'VIP'; aforo = 50; precioCOP = 80000 })
}
$intentoDelete = Invoke-Api DELETE "/api/organizador/eventos/$idConcierto/localidades/$idPlateaOrig"
Verificar "Backend rechaza intentos de modificar, agregar o eliminar localidades (404 sin rutas de edicion)" (
    $intentoPut.Status -eq 404 -and $intentoPatch.Status -eq 404 -and $intentoDelete.Status -eq 404
) "put=$($intentoPut.Status) patch=$($intentoPatch.Status) delete=$($intentoDelete.Status)"
$bd5 = Consultar-EventoBD -EventoId $idConcierto
Verificar "Localidades permanecen identicas en PostgreSQL (Platea 100/30000 y General 250/15000)" (
    $bd5.localidades.Count -eq 2 -and
    $bd5.localidades[0].nombre -eq 'Platea' -and [int]$bd5.localidades[0].aforo -eq 100 -and [int]$bd5.localidades[0].precio_cop -eq 30000 -and
    $bd5.localidades[1].nombre -eq 'General' -and [int]$bd5.localidades[1].aforo -eq 250 -and [int]$bd5.localidades[1].precio_cop -eq 15000
) "bd=$($bd5.localidades | ConvertTo-Json -Compress)"

Write-Host "`n== Escenario 6: Rechazar la publicacion cuando la fecha y hora de inicio ya llegaron o pasaron =="
Invoke-Api POST /api/demo/reloj @{ fechaHora = '2026-12-10T17:00' } | Out-Null
$recital = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Recital de Guitarra'; fecha = '2026-12-10'; horaInicio = '18:00'; lugar = 'Sala Carlos Pinzón'
    localidades = @(@{ nombre = 'General'; aforo = 60; precioCOP = 15000 })
}
$idRecital = [int]$recital.Body.id
Invoke-Api POST /api/demo/reloj @{ fechaHora = '2026-12-10T18:00' } | Out-Null
$pubRecital = Invoke-Api POST "/api/organizador/eventos/$idRecital/publicar"
Verificar "409 Conflict cuando la hora actual iguala exactamente la hora de inicio (18:00)" (
    $pubRecital.Status -eq 409 -and
    $pubRecital.Body.mensaje -eq 'La fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual.'
) "status=$($pubRecital.Status) mensaje=$($pubRecital.Body.mensaje)"
$bd6 = Consultar-EventoBD -EventoId $idRecital
Verificar "Recital de Guitarra permanece en estado borrador en PostgreSQL" ($bd6.evento.estado -eq 'borrador') "estado=$($bd6.evento.estado)"

Write-Host "`n== Escenario 7 (EAC-03): Validar vigencia temporal adelantando el reloj controlable sin espera real =="
Invoke-Api POST /api/demo/reloj @{ fechaHora = '2026-12-10T17:00' } | Out-Null
$muestra = Invoke-Api POST /api/organizador/eventos @{
    nombre = 'Muestra Escénica'; fecha = '2026-12-10'; horaInicio = '18:00'; lugar = 'Teatro 8 de Junio'
    localidades = @(@{ nombre = 'General'; aforo = 80; precioCOP = 12000 })
}
$idMuestra = [int]$muestra.Body.id

$cronometro = [System.Diagnostics.Stopwatch]::StartNew()
$avance = Invoke-Api POST /api/demo/reloj @{ adelantarMinutos = 65 }
$pubMuestra = Invoke-Api POST "/api/organizador/eventos/$idMuestra/publicar"
$cronometro.Stop()

Verificar "Reloj controlable adelantado a 2026-12-10 18:05" (
    $avance.Status -eq 200 -and $avance.Body.fechaHoraBogota -eq '2026-12-10 18:05'
) "reloj=$($avance.Body.fechaHoraBogota)"
Verificar "409 inmediato en $($cronometro.ElapsedMilliseconds) ms (0 s de espera en tiempo real)" (
    $pubMuestra.Status -eq 409 -and
    $cronometro.ElapsedMilliseconds -lt 2000 -and
    $pubMuestra.Body.mensaje -eq 'La fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual.'
) "status=$($pubMuestra.Status) ms=$($cronometro.ElapsedMilliseconds) mensaje=$($pubMuestra.Body.mensaje)"
$bd7 = Consultar-EventoBD -EventoId $idMuestra
Verificar "Muestra Escenica permanece en estado borrador en PostgreSQL" ($bd7.evento.estado -eq 'borrador') "estado=$($bd7.evento.estado)"

Write-Host "`n===================="
Write-Host "Total: $total   Fallos: $fallos   OK: $($total - $fallos)"
Write-Host "===================="

if ($fallos -gt 0) {
    exit 1
}
