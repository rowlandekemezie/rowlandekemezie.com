import { Schema } from "effect"

export const LessonIslands = {
  SoftmaxLab: Schema.Struct({ logits: Schema.String })
}
export const LessonInlineIslands = {}
export const LessonFrontmatter = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  minutes: Schema.NumberFromString
})
