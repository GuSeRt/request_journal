import hudson.plugins.git.BranchSpec
import hudson.plugins.git.GitSCM
import hudson.plugins.git.UserRemoteConfig
import hudson.security.FullControlOnceLoggedInAuthorizationStrategy
import hudson.security.HudsonPrivateSecurityRealm
import jenkins.model.Jenkins
import org.jenkinsci.plugins.workflow.cps.CpsScmFlowDefinition
import org.jenkinsci.plugins.workflow.job.WorkflowJob

def jenkins = Jenkins.get()
def passwordFile = new File(jenkins.rootDir, 'secrets/lab-admin-password')
if (!passwordFile.isFile()) {
    passwordFile.parentFile.mkdirs()
    passwordFile.text = UUID.randomUUID().toString() + '\n'
    passwordFile.setReadable(false, false)
    passwordFile.setReadable(true, true)
}

def realm = new HudsonPrivateSecurityRealm(false)
if (!realm.getAllUsers().any { it.id == 'student' }) {
    realm.createAccount('student', passwordFile.text.trim())
}
jenkins.setSecurityRealm(realm)
def authorization = new FullControlOnceLoggedInAuthorizationStrategy()
authorization.setAllowAnonymousRead(false)
jenkins.setAuthorizationStrategy(authorization)
jenkins.setNumExecutors(1)

def configurePipeline = { jobName, gitRef ->
    def job = jenkins.getItemByFullName(jobName, WorkflowJob) ?: jenkins.createProject(WorkflowJob, jobName)
    def remote = new UserRemoteConfig('https://github.com/GuSeRt/request_journal.git', null, null, null)
    def scm = new GitSCM([remote], [new BranchSpec(gitRef)], false, [], null, null, [])
    job.setDefinition(new CpsScmFlowDefinition(scm, 'Jenkinsfile'))
    job.save()
}

configurePipeline('practice-4', System.getenv('LAB_PR4_REF') ?: 'refs/tags/lab-4')
configurePipeline('practice-5', System.getenv('LAB_PR5_REF') ?: 'refs/tags/lab-5')
jenkins.save()
