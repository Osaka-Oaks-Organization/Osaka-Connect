import { motion } from 'framer-motion'
import {
  FileText,
  HeartHandshake,
  GraduationCap,
  Briefcase,
  Home,
  Heart,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const services = [
  {
    icon: FileText,
    title: 'Benefits Claims',
    description: 'Expert assistance with VA benefits applications and appeals',
    features: ['Disability Claims', 'Pension Benefits', 'Appeals Support', 'Evidence Gathering'],
  },
  {
    icon: Briefcase,
    title: 'Career Services',
    description: 'Professional development and job placement for veterans',
    features: ['Resume Building', 'Interview Prep', 'Job Matching', 'Skills Training'],
  },
  {
    icon: GraduationCap,
    title: 'Education',
    description: 'Navigate GI Bill benefits and educational opportunities',
    features: ['GI Bill Guidance', 'School Selection', 'Certification Prep', 'Tuition Assistance'],
  },
  {
    icon: Home,
    title: 'Housing Assistance',
    description: 'VA home loan guidance and housing resources',
    features: ['VA Loans', 'Housing Grants', 'Adaptive Housing', 'Refinancing'],
  },
  {
    icon: Heart,
    title: 'Healthcare',
    description: 'Comprehensive healthcare benefits and mental health support',
    features: ['VA Healthcare', 'Mental Health', 'PTSD Support', 'Family Care'],
  },
  {
    icon: HeartHandshake,
    title: 'Community Support',
    description: 'Connect with fellow veterans and local resources',
    features: ['Peer Groups', 'Events', 'Local Resources', 'Family Support'],
  },
]

export function ServicesSection() {
  return (
    <section className="py-24 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-black text-osaka-navy mb-4">
            Our Services
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Comprehensive support for every stage of your veteran journey
          </p>
        </motion.div>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-4 mb-12">
            <TabsTrigger value="all">All Services</TabsTrigger>
            <TabsTrigger value="benefits">Benefits</TabsTrigger>
            <TabsTrigger value="career">Career</TabsTrigger>
            <TabsTrigger value="wellness">Wellness</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {services.map((service, index) => (
                <motion.div
                  key={service.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg transition-shadow duration-300 border-2 hover:border-osaka-gold/30">
                    <CardHeader>
                      <div className="w-12 h-12 rounded-lg bg-osaka-navy flex items-center justify-center mb-4">
                        <service.icon className="h-6 w-6 text-osaka-gold" />
                      </div>
                      <CardTitle className="text-osaka-navy">{service.title}</CardTitle>
                      <CardDescription>{service.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {service.features.map((feature) => (
                          <li key={feature} className="flex items-center text-sm text-gray-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-osaka-gold mr-2" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="benefits">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {services.slice(0, 2).map((service, index) => (
                <motion.div
                  key={service.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg transition-shadow duration-300 border-2 hover:border-osaka-gold/30">
                    <CardHeader>
                      <div className="w-12 h-12 rounded-lg bg-osaka-navy flex items-center justify-center mb-4">
                        <service.icon className="h-6 w-6 text-osaka-gold" />
                      </div>
                      <CardTitle className="text-osaka-navy">{service.title}</CardTitle>
                      <CardDescription>{service.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {service.features.map((feature) => (
                          <li key={feature} className="flex items-center text-sm text-gray-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-osaka-gold mr-2" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="career">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {services.slice(1, 3).map((service, index) => (
                <motion.div
                  key={service.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg transition-shadow duration-300 border-2 hover:border-osaka-gold/30">
                    <CardHeader>
                      <div className="w-12 h-12 rounded-lg bg-osaka-navy flex items-center justify-center mb-4">
                        <service.icon className="h-6 w-6 text-osaka-gold" />
                      </div>
                      <CardTitle className="text-osaka-navy">{service.title}</CardTitle>
                      <CardDescription>{service.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {service.features.map((feature) => (
                          <li key={feature} className="flex items-center text-sm text-gray-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-osaka-gold mr-2" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="wellness">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {services.slice(4, 6).map((service, index) => (
                <motion.div
                  key={service.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <Card className="h-full hover:shadow-lg transition-shadow duration-300 border-2 hover:border-osaka-gold/30">
                    <CardHeader>
                      <div className="w-12 h-12 rounded-lg bg-osaka-navy flex items-center justify-center mb-4">
                        <service.icon className="h-6 w-6 text-osaka-gold" />
                      </div>
                      <CardTitle className="text-osaka-navy">{service.title}</CardTitle>
                      <CardDescription>{service.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {service.features.map((feature) => (
                          <li key={feature} className="flex items-center text-sm text-gray-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-osaka-gold mr-2" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  )
}
