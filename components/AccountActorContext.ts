'use client'

import { createContext, useContext } from 'react'

/** Undefined until the browser session is known. Null is a confirmed visitor. */
export const AccountActorContext = createContext<string | null | undefined>(undefined)
export const useAccountActor = () => useContext(AccountActorContext)
