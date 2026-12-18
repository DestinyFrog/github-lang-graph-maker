import { handle } from "./app"

const server = Bun.serve({
    idleTimeout: 120,
    fetch: handle,
})

console.log(`Server running at ${server.url}`)
