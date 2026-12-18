import ejs from "ejs"
import { Owner } from "./database/owner"

// one in-flight update per user, so concurrent requests wait for it instead of reading half-written data
const updates = new Map<string, Promise<void>>()

function update_once(github_user: string, owner: Owner) {
    let pending = updates.get(github_user)
    if (!pending) {
        pending = owner.update().finally(() => updates.delete(github_user))
        updates.set(github_user, pending)
    }
    return pending
}

const server = Bun.serve({
    idleTimeout: 120,
    routes: {
        "/:github_user": async req => {
            try {
                const github_user = req.params.github_user
                if (github_user == "favicon.ico")
                    return new Response("")

                const url = new URL(req.url)
                const reload = !!url.searchParams.get("reload")

                const { existed, owner } = await Owner.get_or_insert(github_user)

                const in_flight = updates.get(github_user)
                if (in_flight)
                    await in_flight
                else if (!existed || owner.should_reload() || reload)
                    await update_once(github_user, owner)

                const remove_background = url.searchParams.get("remove-background") === "true"

                const background_color = url.searchParams.get("background-color") || "#ffffff"

                const tags_str = url.searchParams.get("tags") || ''
                const tags = tags_str.split(',').filter(str => !!str)

                const limit_str = url.searchParams.get("limit")
                const limit = limit_str ? parseInt(limit_str) : null

                let languages = await owner.get_full_languages_usage(tags, limit)

                // self-heal owners stored with no data (e.g. a first update that failed earlier)
                if (languages.length === 0 && tags.length === 0 && !in_flight && existed && !reload) {
                    await update_once(github_user, owner)
                    languages = await owner.get_full_languages_usage(tags, limit)
                }
                const total = languages.reduce((acc, language) => acc + language.usage, 0)

                const file = Bun.file('./sector_chart.ejs')
                const template_str = await file.text()
                const output_svg = ejs.render(template_str, { total, languages, remove_background, background_color })

                return new Response(output_svg, { headers: { "Content-Type": "image/svg+xml" }})
            }
            catch (err) {
                console.error(err)

                if (err instanceof Error)
                    return Response.json({ message: err.message }, { status: 500 })

                return Response.json({ message: String(err) }, { status: 500 })
            }
        },
    }
})

console.log(`Server running at ${server.url}`);
