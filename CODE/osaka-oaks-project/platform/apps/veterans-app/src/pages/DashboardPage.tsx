import { useOktaAuth } from '@okta/okta-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FileText, Calendar, Award } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function DashboardPage() {
  const { authState } = useOktaAuth()

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-black text-osaka-navy mb-2">
            Welcome back, {authState?.idToken?.claims.name || 'Veteran'}
          </h1>
          <p className="text-gray-600">
            Here's an overview of your benefits and claims status
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Active Claims</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-osaka-navy">3</div>
              <p className="text-sm text-gray-600 mt-1">2 pending review</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Appointments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-osaka-navy">2</div>
              <p className="text-sm text-gray-600 mt-1">Next: May 15</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Documents</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-osaka-navy">12</div>
              <p className="text-sm text-gray-600 mt-1">All organized</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Notifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-osaka-navy">5</div>
              <p className="text-sm text-gray-600 mt-1">3 new</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="claims" className="space-y-6">
          <TabsList>
            <TabsTrigger value="claims">Claims</TabsTrigger>
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="benefits">Benefits</TabsTrigger>
          </TabsList>

          <TabsContent value="claims" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-osaka-gold" />
                  Active Claims
                </CardTitle>
                <CardDescription>
                  Track the status of your VA benefits claims
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { id: '2024-001', type: 'Disability Compensation', status: 'Under Review', date: 'May 1, 2026' },
                    { id: '2024-002', type: 'Education Benefits', status: 'Approved', date: 'Apr 15, 2026' },
                    { id: '2024-003', type: 'Housing Assistance', status: 'Pending Documents', date: 'May 10, 2026' },
                  ].map((claim) => (
                    <div
                      key={claim.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-osaka-navy">{claim.type}</div>
                        <div className="text-sm text-gray-600">
                          Claim #{claim.id} • Filed {claim.date}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                          claim.status === 'Approved' ? 'bg-green-100 text-green-800' :
                          claim.status === 'Under Review' ? 'bg-blue-100 text-blue-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {claim.status}
                        </span>
                        <Button variant="link" className="mt-1">View Details</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appointments" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2 text-osaka-gold" />
                  Upcoming Appointments
                </CardTitle>
                <CardDescription>
                  Your scheduled appointments and events
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { title: 'VA Health Checkup', date: 'May 15, 2026', time: '10:00 AM', location: 'VA Medical Center' },
                    { title: 'Benefits Counseling', date: 'May 22, 2026', time: '2:30 PM', location: 'Virtual Meeting' },
                  ].map((apt, idx) => (
                    <div key={idx} className="flex items-start justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-semibold text-osaka-navy">{apt.title}</div>
                        <div className="text-sm text-gray-600 mt-1">
                          {apt.date} at {apt.time}
                        </div>
                        <div className="text-sm text-gray-500">{apt.location}</div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">Reschedule</Button>
                        <Button size="sm" className="bg-osaka-navy text-white">Join</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-osaka-gold" />
                  My Documents
                </CardTitle>
                <CardDescription>
                  Access and manage your important documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>Your documents will appear here</p>
                  <Button className="mt-4 bg-osaka-navy">Upload Document</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="benefits" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Award className="h-5 w-5 mr-2 text-osaka-gold" />
                  Your Benefits
                </CardTitle>
                <CardDescription>
                  Explore and apply for veteran benefits
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { name: 'Disability Compensation', status: 'Active', amount: '$2,400/mo' },
                    { name: 'Education (GI Bill)', status: 'Eligible', amount: 'Available' },
                    { name: 'Home Loan', status: 'Eligible', amount: 'Apply Now' },
                    { name: 'Healthcare', status: 'Active', amount: 'Enrolled' },
                  ].map((benefit, idx) => (
                    <div key={idx} className="p-4 border rounded-lg hover:border-osaka-gold/50 transition-colors">
                      <div className="font-semibold text-osaka-navy">{benefit.name}</div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm text-gray-600">{benefit.status}</span>
                        <span className="text-sm font-medium text-osaka-gold">{benefit.amount}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
