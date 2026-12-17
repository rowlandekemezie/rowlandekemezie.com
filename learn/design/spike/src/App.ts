import { Schema } from "effect"
import { Component, Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { AppRoute } from "./routes.ts"

const LessonBody = Component.lazy("LessonBody", () => import("./pages/LessonBody.ts").then((m) => m.LessonBody))

export const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } })

export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: AppMessage
}).make({
  init: ($) => ({ route: $.props.route }),
  update: { ChangedRoute: (_, { route }) => ({ route }) },
  subscriptions: ({ model }) => [Router.subscription(AppRoute, model.route, (route) => AppMessage.ChangedRoute({ route }))],
  head: () => [Head.titleTemplate((t) => `${t} · Spike`), HtmlHead.lang("en")],
  view: (h, { route }) =>
    h.div(
      h.nav(h.a.attr("href", AppRoute.Home.href()).children("Home"), " ", h.a.attr("href", AppRoute.Lesson.href({ params: { id: "tf.attention" } })).children("Attention")),
      h.main(
        AppRoute.match(route, {
          Home: () => h.h1("Home"),
          Lesson: (r) => LessonBody(h, { key: AppRoute.printPath(r), fallback: () => h.p("Loading lesson…") }),
          NotFound: () => h.h1("Not found")
        })
      )
    )
})
