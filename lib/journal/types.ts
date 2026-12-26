/* Shared by the journal page and its API. */

export interface Answer {
  question: string
  answer: string
}

/* What the AI pulled out of an entry, waiting for a yes or no */
export interface Review {
  facts: string[]
  voice: Answer[]
  leftOut: string[]
}

export interface PublishedFact {
  id: string
  date: string
  text: string
}

export interface PublishedAnswer extends Answer {
  id: string
  date: string
}

/* Everything the public chatbot is allowed to know from the journal */
export interface Published {
  facts: PublishedFact[]
  voice: PublishedAnswer[]
}
