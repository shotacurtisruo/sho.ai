"use client"

import { useEffect, useRef } from "react"

/* A textarea as tall as its text */
export default function AutoTextarea(props: React.ComponentProps<"textarea">) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight + 2}px`
  }, [props.value])

  return <textarea ref={ref} {...props} />
}
