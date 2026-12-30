'use client'

import dynamic from 'next/dynamic'

// A pr?via continua com SSR. A home sem Watch n?o precisa do cat?logo de efeitos.
export default dynamic(() => import('./WatchVisitorHomeView'))
