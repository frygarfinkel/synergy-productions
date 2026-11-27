import { createContext, useContext, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { emptyDraft, type Draft } from '../lib/inquiry.ts'

type Value = [Draft, Dispatch<SetStateAction<Draft>>]

const InquiryContext = createContext<Value | null>(null)

/** Shares the visitor's answers between the rental cards and the inquiry form. */
export function InquiryProvider({ children }: { children: ReactNode }) {
  const value = useState<Draft>(emptyDraft)
  return <InquiryContext.Provider value={value}>{children}</InquiryContext.Provider>
}

export function useInquiry(): Value {
  const value = useContext(InquiryContext)
  if (!value) throw new Error('useInquiry must be used inside InquiryProvider')
  return value
}
