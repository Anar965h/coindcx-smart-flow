import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return "-"
  
  if (num >= 1e9) {
    return (num / 1e9).toFixed(2) + "B"
  }
  if (num >= 1e6) {
    return (num / 1e6).toFixed(2) + "M"
  }
  if (num >= 1e3) {
    return (num / 1e3).toFixed(2) + "K"
  }
  
  if (num < 0.01 && num > -0.01 && num !== 0) {
    return num.toExponential(2)
  }
  
  return num.toLocaleString(undefined, { maximumFractionDigits: 4, minimumFractionDigits: 2 })
}

export function formatCurrency(num: number | null | undefined): string {
  if (num === null || num === undefined) return "-"
  return "$" + formatNumber(num)
}

export function formatPercent(num: number | null | undefined): string {
  if (num === null || num === undefined) return "-"
  const sign = num > 0 ? "+" : ""
  return sign + num.toFixed(2) + "%"
}

export function timeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}
