import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/(public)/learn')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/(public)/learn"!</div>
}
