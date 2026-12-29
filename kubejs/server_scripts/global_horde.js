// Global synchronized Horde Event scheduler (replaces per-player scheduling in The Hordes)
// Requires hordesCommandOnly = true in config/hordes-common.toml

const GLOBAL_HORDE = {
    dayLength: 24000,
    spawnDays: 25,
    spawnVariation: 3, // +0 to +3 days random variation
    startTime: 18000,
    startBuffer: 1200,
    duration: 6000
}

function pickNextHordeDay(currentDay) {
    const variation = Math.floor(Math.random() * (GLOBAL_HORDE.spawnVariation + 1))
    return currentDay + GLOBAL_HORDE.spawnDays + variation
}

ServerEvents.tick(event => {
    const server = event.server
    if (server.tickCount % 20 !== 0) return

    const overworld = server.overworld()
    if (!overworld) return

    const dayTime = Number(overworld.getDayTime())
    const currentDay = Math.floor(dayTime / GLOBAL_HORDE.dayLength)
    const timeOfDay = dayTime % GLOBAL_HORDE.dayLength
    const data = server.persistentData

    if (!data.contains('globalHordeNextDay')) {
        const nextDay = pickNextHordeDay(currentDay)
        data.putInt('globalHordeNextDay', nextDay)
        console.info(`[global_horde] Initialized next global horde day to ${nextDay} (current day: ${currentDay})`)
        return
    }

    const nextDay = data.getInt('globalHordeNextDay')
    const lastTriggered = data.contains('globalHordeLastTriggeredDay') ? data.getInt('globalHordeLastTriggeredDay') : -1

    if (currentDay < nextDay) return
    if (lastTriggered === currentDay) return
    if (timeOfDay < GLOBAL_HORDE.startTime || timeOfDay >= GLOBAL_HORDE.startTime + GLOBAL_HORDE.startBuffer) return
    if (server.playerList.playerCount === 0) return

    // CommandStartHordeEvent calls HordeEvent.tryStartEvent, which sends the original message and sound.
    server.runCommandSilent(`hordes start @a ${GLOBAL_HORDE.duration}`)

    const newNextDay = pickNextHordeDay(currentDay)
    data.putInt('globalHordeLastTriggeredDay', currentDay)
    data.putInt('globalHordeNextDay', newNextDay)
    console.info(`[global_horde] Triggered global horde on day ${currentDay} for all online players. Next horde day: ${newNextDay}`)
})
