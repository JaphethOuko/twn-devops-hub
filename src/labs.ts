// KodeKloud deep links per module (brief §5, checked 2026-11-25). Links out only; JJ signs in with his own login.
export type LabLink = { label: string; url: string; kind: 'course' | 'playground' | 'path' }
const K = 'https://kodekloud.com/'
const c = (slug: string, label: string): LabLink => ({ label, url: K + 'courses/' + slug, kind: 'course' })
const p = (slug: string, label: string): LabLink => ({ label, url: K + slug, kind: 'playground' })
export const LABS: Record<string, { links: LabLink[]; match: string; minutes: number }> = {
  m0: { links: [{ label: 'DevOps Engineer learning path', url: K + 'learning-path/devops-engineer', kind: 'path' }], match: 'Roadmap, not a lab', minutes: 10 },
  m1: { links: [c('fundamentals-of-devops', 'Fundamentals of DevOps'), { label: '100 Days of DevOps (daily tasks)', url: K + '100-days-of-devops', kind: 'path' }], match: 'Course', minutes: 20 },
  m2: { links: [c('the-linux-basics-course', 'Learning Linux Basics Course & Labs'), c('shell-scripts-for-beginners', 'Shell Scripts for Beginners'), p('playgrounds/playground-ubuntu', 'Ubuntu playground')], match: 'Exact', minutes: 20 },
  m3: { links: [c('git-for-beginners', 'Git for Beginners'), p('playgrounds/playground-git', 'Git playground')], match: 'Exact', minutes: 20 },
  mdb: { links: [c('database-fundamentals', 'Database Fundamentals'), p('playgrounds/playground-mysql', 'MySQL playground')], match: 'Exact', minutes: 20 },
  m4: { links: [p('playgrounds/playground-maven', 'Maven playground'), p('playgrounds/playground-nodejs', 'Node.js playground'), p('playgrounds/playground-java', 'Java playground')], match: 'Playgrounds only (no build-tools course found)', minutes: 20 },
  m5: { links: [c('cloud-computing-fundamentals', 'Cloud Computing Fundamentals'), p('playgrounds/playground-ubuntu', 'Ubuntu playground (for the server steps)')], match: 'No DigitalOcean lab; Ubuntu box for the server steps', minutes: 20 },
  m6: { links: [p('playgrounds/playground-docker', 'Docker playground (run Nexus as a container)'), p('playgrounds/playground-ci-cd', 'CI/CD playground')], match: 'No Nexus lab found; fallback', minutes: 20 },
  m7: { links: [c('docker-training-course-for-the-absolute-beginner', 'Docker for the Absolute Beginner'), p('playgrounds/playground-docker', 'Docker playground')], match: 'Exact', minutes: 20 },
  m8: { links: [c('jenkins-for-beginners', 'Jenkins for Beginners'), c('jenkins-pipelines', 'Jenkins Pipelines'), p('playgrounds/playground-jenkins', 'Jenkins playground')], match: 'Exact', minutes: 25 },
  m9: { links: [c('crash-course-aws-basics', 'Crash Course: AWS Basics'), c('aws-iam', 'AWS IAM'), c('amazon-elastic-compute-cloud-ec2', 'Amazon EC2'), p('cloud-playgrounds/aws', 'AWS cloud playground')], match: 'Exact (AWS sandbox)', minutes: 25 },
  m10: { links: [c('kubernetes-for-the-absolute-beginners-hands-on-tutorial', 'Kubernetes for the Absolute Beginners'), c('helm-for-beginners', 'Helm for Beginners'), p('playgrounds/playground-kubernetes-multi-node-latest', 'Kubernetes multi-node playground'), p('playgrounds/playground-helm', 'Helm playground')], match: 'Exact', minutes: 25 },
  m11: { links: [c('aws-eks', 'AWS EKS'), p('cloud-playgrounds/aws', 'AWS cloud playground')], match: 'Exact', minutes: 25 },
  m12: { links: [c('terraform-basics-training-course', 'Terraform Basics'), p('playgrounds/playground-terraform', 'Terraform playground (LocalStack)'), p('playgrounds/playground-terraform-aws', 'Terraform + AWS playground')], match: 'Exact', minutes: 25 },
  m13: { links: [c('python-basics', 'Python Basics'), p('playgrounds/playground-python', 'Python playground')], match: 'Exact', minutes: 20 },
  m14: { links: [p('playgrounds/playground-python', 'Python playground'), p('cloud-playgrounds/aws', 'AWS cloud playground'), c('learn-by-doing-automated-remediation-with-python-for-aiops', 'Related: Automated Remediation with Python')], match: 'Partial (no boto3 course found)', minutes: 25 },
  m15: { links: [c('ansible-for-the-absolute-beginners-course', 'Ansible for the Absolute Beginner'), p('playgrounds/playground-ansible', 'Ansible playground')], match: 'Exact', minutes: 25 },
  m16: { links: [c('grafana-prometheus-for-metrics-driven-observability', 'Grafana & Prometheus for Observability'), c('prometheus-certified-associate-pca', 'Prometheus Certified Associate (PCA)'), p('playgrounds/playground-prometheus-grafana', 'Prometheus + Grafana playground')], match: 'Exact', minutes: 25 },
  m17: { links: [c('devops-interview-prep-course', 'DevOps Interview Prep')], match: 'Course', minutes: 20 },
}
