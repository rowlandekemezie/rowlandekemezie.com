import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"

export const softmax = (logits: ReadonlyArray<number>, temperature: number): Array<number> => {
  const scaled = logits.map((x) => x / temperature)
  const max = Math.max(...scaled)
  const exps = scaled.map((x) => Math.exp(x - max))
  const sum = exps.reduce((a, b) => a + b, 0)
  return exps.map((e) => e / sum)
}

const Message = UiSchema.TaggedEnum({ ChangedTemperature: { value: Schema.String } })

export const SoftmaxLab = Html.component({
  name: "SoftmaxLab",
  props: Schema.Struct({ logits: Schema.String }),
  model: Schema.Struct({ temperature: Schema.Number }),
  message: Message
}).make({
  init: () => ({ temperature: 1 }),
  update: { ChangedTemperature: ($, { value }) => $.evolve({ temperature: Number(value) }) },
  view: (h, model) => {
    const logits = h.props.logits.split(",").map(Number)
    const p = softmax(logits, model.temperature)
    return h.figure.class("lab").children(
      h.label.children(
        "Temperature ",
        h.input.attrs({ type: "range", min: "0.1", max: "5", step: "0.1" }).value(String(model.temperature))
          .on("input", ({ value }) => Message.ChangedTemperature({ value })),
        h.output.children(model.temperature.toFixed(1))
      ),
      h.svg.attrs({ viewBox: "0 0 200 100", width: "400", role: "img", "aria-label": `Probabilities ${p.map((x) => x.toFixed(2)).join(", ")}` }).children(
        p.map((x, i) => h.rect.attrs({ x: String(10 + i * 45), y: String(100 - x * 100), width: "35", height: String(x * 100), fill: "currentColor" }))
      )
    )
  }
})
