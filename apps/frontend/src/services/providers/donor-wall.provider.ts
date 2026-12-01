import request from '@/lib/request'
import type { TUpdateDonorWallProfile } from '@zerocancer/shared'
import type {
  TDonorWallEntryResponse,
  TDonorWallResponse,
  TMyDonorWallProfileResponse,
} from '@zerocancer/shared/types'
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'

const DONOR_WALL_KEY = 'donor-wall'

/** Donors who opted in to the homepage donor wall. */
export const donorWall = () =>
  queryOptions({
    queryKey: [DONOR_WALL_KEY, 'list'],
    queryFn: () => request.get('/api/donor-wall') as Promise<TDonorWallResponse>,
    staleTime: 5 * 60 * 1000,
  })

export const donorWallEntry = (id: string) =>
  queryOptions({
    queryKey: [DONOR_WALL_KEY, 'entry', id],
    queryFn: () =>
      request.get(`/api/donor-wall/${encodeURIComponent(id)}`) as Promise<
        TDonorWallEntryResponse
      >,
    enabled: Boolean(id),
  })

/** The signed-in donor's own wall settings. */
export const myDonorWallProfile = () =>
  queryOptions({
    queryKey: [DONOR_WALL_KEY, 'me'],
    queryFn: () =>
      request.get('/api/donor-wall/me') as Promise<TMyDonorWallProfileResponse>,
  })

export const useUpdateMyDonorWallProfile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: TUpdateDonorWallProfile) =>
      request.put('/api/donor-wall/me', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DONOR_WALL_KEY] })
    },
  })
}
