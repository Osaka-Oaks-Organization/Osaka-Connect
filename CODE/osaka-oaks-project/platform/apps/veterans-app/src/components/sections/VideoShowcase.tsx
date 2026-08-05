import { motion } from 'framer-motion'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Play, Users, Award, Heart } from 'lucide-react'

export function VideoShowcase() {
  const videos = {
    featured: {
      title: 'Welcome to VeteransConnect',
      description: 'Learn how VeteransConnect helps you access your benefits faster',
      // Placeholder - replace with actual video URL
      videoUrl: '/videos/welcome.mp4',
      thumbnail: '/images/video-thumbnail-welcome.jpg',
      youtubeId: '', // Add YouTube ID when available
    },
    tutorials: [
      {
        title: 'How to File a VA Claim',
        description: 'Step-by-step guide to filing your first VA benefits claim',
        thumbnail: '/images/tutorial-claim.jpg',
        youtubeId: '', // Add YouTube ID
        duration: '5:30',
      },
      {
        title: 'Understanding Your Benefits',
        description: 'Overview of available VA benefits and eligibility',
        thumbnail: '/images/tutorial-benefits.jpg',
        youtubeId: '', // Add YouTube ID
        duration: '8:15',
      },
      {
        title: 'Navigating the Dashboard',
        description: 'Quick tour of your VeteransConnect dashboard',
        thumbnail: '/images/tutorial-dashboard.jpg',
        youtubeId: '', // Add YouTube ID
        duration: '3:45',
      },
    ],
    testimonials: [
      {
        name: 'John V.',
        branch: 'Army Veteran',
        quote: 'VeteransConnect made filing my claim so much easier. Got approved in 3 months!',
        videoId: '', // Add video ID
        thumbnail: '/images/testimonial-1.jpg',
      },
      {
        name: 'Maria S.',
        branch: 'Navy Veteran',
        quote: 'Finally, a platform that understands what veterans need. Highly recommend!',
        videoId: '', // Add video ID
        thumbnail: '/images/testimonial-2.jpg',
      },
    ],
  }

  return (
    <section className="py-24 bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-osaka-gold/10 mb-6">
            <Play className="h-8 w-8 text-osaka-gold" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-osaka-navy mb-4">
            Video Resources
          </h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Watch our video guides and success stories to get the most out of VeteransConnect
          </p>
        </motion.div>

        <Tabs defaultValue="featured" className="w-full">
          <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-3 mb-12">
            <TabsTrigger value="featured">Featured</TabsTrigger>
            <TabsTrigger value="tutorials">Tutorials</TabsTrigger>
            <TabsTrigger value="testimonials">Testimonials</TabsTrigger>
          </TabsList>

          {/* Featured Video */}
          <TabsContent value="featured">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="max-w-4xl mx-auto"
            >
              <Card className="overflow-hidden border-2 border-osaka-gold/20">
                <div className="aspect-video bg-gradient-to-br from-osaka-navy to-osaka-navy/80 flex items-center justify-center">
                  {/* Replace with VideoPlayer when video available */}
                  <div className="text-center text-white p-8">
                    <Play className="h-20 w-20 mx-auto mb-4 text-osaka-gold" />
                    <h3 className="text-2xl font-bold mb-2">{videos.featured.title}</h3>
                    <p className="text-osaka-light-blue/80">{videos.featured.description}</p>
                    <p className="text-sm text-osaka-light-blue/60 mt-4">
                      Video coming soon - Add your video file or YouTube link
                    </p>
                  </div>
                  {/* Uncomment when video available:
                  {videos.featured.youtubeId ? (
                    <YouTubeEmbed videoId={videos.featured.youtubeId} title={videos.featured.title} />
                  ) : (
                    <VideoPlayer
                      videoUrl={videos.featured.videoUrl}
                      title={videos.featured.title}
                      description={videos.featured.description}
                      thumbnail={videos.featured.thumbnail}
                    />
                  )}
                  */}
                </div>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Tutorial Videos */}
          <TabsContent value="tutorials">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos.tutorials.map((tutorial, index) => (
                <motion.div
                  key={tutorial.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="overflow-hidden hover:shadow-xl transition-shadow cursor-pointer group">
                    <div className="relative aspect-video bg-gradient-to-br from-osaka-navy to-osaka-navy/80">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-16 h-16 rounded-full bg-osaka-gold/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-osaka-gold/30 transition-colors">
                          <Play className="h-8 w-8 text-osaka-gold" />
                        </div>
                      </div>
                      <div className="absolute bottom-2 right-2 bg-black/80 text-white px-2 py-1 rounded text-xs font-semibold">
                        {tutorial.duration}
                      </div>
                    </div>
                    <CardHeader>
                      <CardTitle className="text-osaka-navy group-hover:text-osaka-gold transition-colors">
                        {tutorial.title}
                      </CardTitle>
                      <CardDescription>{tutorial.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* Testimonial Videos */}
          <TabsContent value="testimonials">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {videos.testimonials.map((testimonial, index) => (
                <motion.div
                  key={testimonial.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="overflow-hidden hover:shadow-xl transition-shadow">
                    <div className="relative aspect-video bg-gradient-to-br from-osaka-navy to-osaka-navy/80">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center text-white p-6">
                          <Heart className="h-12 w-12 mx-auto mb-4 text-osaka-gold" />
                          <p className="text-lg italic mb-4">"{testimonial.quote}"</p>
                          <div className="flex items-center justify-center space-x-2">
                            <Users className="h-4 w-4 text-osaka-gold" />
                            <span className="font-semibold">{testimonial.name}</span>
                          </div>
                          <p className="text-sm text-osaka-light-blue/70 mt-1">{testimonial.branch}</p>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Add Your Story CTA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-12"
            >
              <Card className="border-2 border-dashed border-osaka-gold/50 bg-osaka-gold/5">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Award className="h-12 w-12 text-osaka-gold mb-4" />
                  <h3 className="text-xl font-bold text-osaka-navy mb-2">
                    Share Your Success Story
                  </h3>
                  <p className="text-gray-600 text-center mb-6 max-w-md">
                    Help other veterans by sharing how VeteransConnect helped you access your benefits
                  </p>
                  <button className="px-6 py-3 bg-osaka-gold text-osaka-navy font-semibold rounded-lg hover:bg-osaka-gold/90 transition-colors">
                    Submit Your Story
                  </button>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>

        {/* Video Upload Instructions */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-12 text-center"
        >
          <Card className="bg-osaka-navy/5 border-osaka-navy/10">
            <CardContent className="py-8">
              <h4 className="font-semibold text-osaka-navy mb-2">
                📹 Ready to Add Your Videos?
              </h4>
              <p className="text-sm text-gray-600">
                Place your video files in <code className="bg-gray-200 px-2 py-1 rounded">public/videos/</code> or add YouTube/Vimeo IDs to enable playback
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  )
}
