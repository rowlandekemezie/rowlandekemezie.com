---
id: tf.attention
title: Attention
minutes: 20
---

An RNN squeezes everything into one vector. Attention lets every token look up every earlier token, at cost `$O(n^2)$`.

```math
\mathrm{Attention}(Q,K,V) = \mathrm{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
```

::SoftmaxLab{logits="2,1,0.1,-1"}

```python
weights = softmax(q @ k.T / math.sqrt(d))
```
