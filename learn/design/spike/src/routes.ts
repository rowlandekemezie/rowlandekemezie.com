import { Schema } from "effect"
import { Route } from "effect/ui"

export const AppRoute = Route.union({
  Home: Route.make("/"),
  Lesson: Route.make("/lessons/:id", { params: { id: Schema.String } }),
  NotFound: Route.make("/*")
})
