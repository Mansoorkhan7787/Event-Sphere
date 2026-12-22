import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { apiClient } from '../../api/axiosClient'
import { Button, EmptyState } from '../../components/ui'
import { env } from '../../config/env'
import { exhibitorService } from '../../services'
import { useAppStore } from '../../stores/useAppStore'

export function ExhibitorProfilePage() {
  const { exhibitorId } = useParams()
  const navigate = useNavigate()
  const currentUser = useAppStore((state) => state.currentUser)
  const query = useQuery({ queryKey: ['exhibitor', exhibitorId], queryFn: () => exhibitorService.getById(exhibitorId) })
  const products = useQuery({ queryKey: ['exhibitor-products', exhibitorId], queryFn: () => apiClient.get('/products', { params: { exhibitorId, isPublished: true } }), enabled: !env.useMocks })
  const inquiry = useMutation({ mutationFn: () => apiClient.post('/conversations', { participantId: query.data.data.userId }), onSuccess: (result) => navigate(`/${currentUser.role}/messages`, { state: { conversationId: result.data.id } }), onError: (error) => toast.error(error.message) })
  if (query.isLoading) return <div className="route-loader"><span /><p>Loading exhibitor…</p></div>
  const exhibitor = query.data?.data
  if (!exhibitor) return <EmptyState title="Exhibitor not found" description="This profile is unavailable." />
  const logo = exhibitor.companyLogoUrl?.startsWith('/api/') ? `${new URL(env.apiBaseUrl).origin}${exhibitor.companyLogoUrl}` : exhibitor.companyLogoUrl
  const catalogue = env.useMocks ? exhibitor.products || [] : products.data?.data || []
  return <article className="company-profile-public"><header><div className="company-profile-public__logo">{logo ? <img src={logo} alt={`${exhibitor.name} logo`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : exhibitor.initials}</div><div><span className="eyebrow">Exhibitor</span><h1>{exhibitor.name}</h1><p>{exhibitor.industry}</p></div>{!env.useMocks && exhibitor.publicContactEnabled && (currentUser ? <Button onClick={() => inquiry.mutate()} loading={inquiry.isPending}>Send inquiry</Button> : <Link className="button button--primary" to="/login">Sign in to send inquiry</Link>)}</header><div className="company-profile-public__grid"><main><section><h2>Company overview</h2><p>{exhibitor.description || 'No description provided.'}</p>{exhibitor.website && <a href={exhibitor.website} target="_blank" rel="noreferrer">Visit company website</a>}</section><section><h2>Products and services</h2><div className="product-showcase">{catalogue.map((product, index) => <article key={product.id || index}><h3>{typeof product === 'string' ? product : product.name}</h3>{product.description && <p>{product.description}</p>}</article>)}</div>{!catalogue.length && <p>No published products yet.</p>}</section></main><aside><dl><div><dt>Industry</dt><dd>{exhibitor.industry}</dd></div>{exhibitor.publicContactEnabled && exhibitor.contactEmail && <div><dt>Public email</dt><dd><a href={`mailto:${exhibitor.contactEmail}`}>{exhibitor.contactEmail}</a></dd></div>}</dl></aside></div></article>
}
