import Image from "next/image"
import { PORTRAIT } from "@/lib/site"

interface PortraitProps {
  className: string
  sizes: string
  /* Pass "" where the name is already written next to the photo */
  alt?: string
  priority?: boolean
}

export default function Portrait({ className, sizes, alt = PORTRAIT.alt, priority }: PortraitProps) {
  return (
    <div className={`relative shrink-0 overflow-hidden bg-card ${className}`}>
      <Image
        src={PORTRAIT.src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
        style={{ objectPosition: PORTRAIT.focus }}
      />
    </div>
  )
}
