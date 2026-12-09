"""Reviewed spelling/abbreviation equivalences, not related-skill inference.

Keep versioned products and different frameworks separate. Do not add ambiguous
short codes merely to improve recall. Each alias must resolve to one concept.
"""
import re
import unicodedata

# Canonical concept -> equivalent labels. Canonical labels also map to themselves.
SKILL_ALIASES = {
    # Languages and runtimes
    'javascript': ('js', 'java script', 'ecmascript', 'ecma script'),
    'typescript': ('ts', 'type script'),
    'c++': ('cpp', 'cplusplus', 'c plus plus', 'c plusplus'),
    'c#': ('csharp', 'c sharp', 'c-sharp'),
    'f#': ('fsharp', 'f sharp', 'f-sharp'),
    'objective-c': ('objective c', 'objc', 'obj-c'),
    'visual basic .net': ('vb.net', 'vbnet', 'vb net', 'visual basic net'),
    'golang': ('go', 'go language', 'go programming', 'go programming language'),
    'python': ('python programming', 'python language'),
    'java': ('java programming', 'java language'),
    'kotlin': ('kotlin programming',),
    'rust': ('rust programming', 'rust language'),
    'ruby': ('ruby programming', 'ruby language'),
    'powershell': ('power shell', 'microsoft powershell'),
    'node.js': ('nodejs', 'node js', 'node.js runtime'),
    '.net': ('dotnet', 'dot net', 'microsoft .net'),
    '.net core': ('dotnet core', 'dot net core', 'net core'),
    '.net framework': ('dotnet framework', 'dot net framework', 'net framework'),
    # Web/mobile frameworks; AngularJS and React Native deliberately stay separate
    'react': ('reactjs', 'react.js', 'react js'),
    'react native': ('reactnative', 'react-native'),
    'angular': ('angular framework',),
    'angularjs': ('angular.js', 'angular js', 'angular 1', 'angular 1.x'),
    'vue.js': ('vue', 'vuejs', 'vue js'),
    'next.js': ('nextjs', 'next js'),
    'nuxt.js': ('nuxt', 'nuxtjs', 'nuxt js'),
    'express.js': ('expressjs', 'express js'),
    'nestjs': ('nest.js', 'nest js'),
    'sveltekit': ('svelte kit', 'svelte-kit'),
    'asp.net': ('aspnet', 'asp net', 'active server pages .net'),
    'asp.net core': ('aspnet core', 'asp net core'),
    'spring boot': ('springboot', 'spring-boot'),
    'spring framework': ('springframework',),
    'ruby on rails': ('rubyonrails', 'ruby-on-rails', 'ror'),
    'fastapi': ('fast api', 'fast-api'),
    'django': ('django framework',),
    'flask': ('flask framework',),
    'html': ('hypertext markup language',),
    'css': ('cascading style sheets', 'cascading stylesheets'),
    'sass': ('syntactically awesome style sheets',),
    'tailwind css': ('tailwindcss', 'tailwind'),
    'jquery': ('j query', 'jquery.js'),
    'graphql': ('graph ql',),
    'rest api': ('restful api', 'rest apis', 'restful apis', 'restful web services'),
    'grpc': ('g rpc',),
    # Databases and messaging
    'postgresql': ('postgres', 'postgre sql', 'postgre-sql'),
    'mysql': ('my sql', 'my-sql'),
    'microsoft sql server': ('ms sql server', 'mssql', 'ms sql', 'sql server'),
    'oracle database': ('oracle db', 'oracledb', 'oracle rdbms'),
    'mongodb': ('mongo db', 'mongo'),
    'mariadb': ('maria db',),
    'sqlite': ('sqlite3', 'sqlite 3'),
    'cassandra': ('apache cassandra',),
    'elasticsearch': ('elastic search',),
    'opensearch': ('open search', 'amazon opensearch'),
    'dynamodb': ('dynamo db', 'amazon dynamodb', 'aws dynamodb'),
    'redis': ('redis database',),
    'apache kafka': ('kafka',),
    'rabbitmq': ('rabbit mq',),
    'activemq': ('active mq', 'apache activemq'),
    # Cloud, containers and delivery
    'aws': ('amazon web services', 'amazon web service'),
    'microsoft azure': ('azure', 'ms azure'),
    'gcp': ('google cloud', 'google cloud platform'),
    'amazon ec2': ('aws ec2', 'elastic compute cloud'),
    'amazon s3': ('aws s3', 'amazon simple storage service'),
    'aws lambda': ('amazon lambda',),
    'amazon eks': ('aws eks', 'elastic kubernetes service'),
    'azure kubernetes service': ('aks', 'azure aks'),
    'google kubernetes engine': ('gke', 'google gke'),
    'kubernetes': ('k8s', 'kube'),
    'docker': ('docker containers',),
    'terraform': ('hashicorp terraform', 'hashi corp terraform'),
    'ansible': ('red hat ansible', 'redhat ansible'),
    'jenkins': ('jenkins ci',),
    'github actions': ('github action', 'githubactions'),
    'gitlab ci/cd': ('gitlab ci', 'gitlab cicd', 'gitlab ci cd'),
    'ci/cd': ('ci cd', 'ci-cd', 'cicd', 'continuous integration and continuous delivery',
              'continuous integration/continuous delivery'),
    'infrastructure as code': ('iac', 'infrastructure-as-code'),
    'site reliability engineering': ('sre', 'site reliability engineer'),
    'prometheus': ('prometheus monitoring',),
    'grafana': ('grafana dashboards',),
    'nginx': ('nginx server',),
    # Data and analytics
    'machine learning': ('ml', 'machine-learning'),
    'deep learning': ('deep-learning',),
    'natural language processing': ('nlp', 'natural-language processing'),
    'large language models': ('llm', 'llms', 'large language model'),
    'retrieval augmented generation': ('rag', 'retrieval-augmented generation'),
    'artificial intelligence': ('ai',),
    'tensorflow': ('tensor flow',),
    'pytorch': ('py torch', 'torch pytorch'),
    'scikit-learn': ('scikit learn', 'sklearn'),
    'numpy': ('num py',),
    'pandas': ('python pandas',),
    'apache spark': ('spark',),
    'pyspark': ('py spark',),
    'apache airflow': ('airflow',),
    'apache hadoop': ('hadoop',),
    'power bi': ('powerbi', 'microsoft power bi'),
    'tableau': ('tableau software',),
    'etl': ('extract transform load', 'extract-transform-load', 'extract, transform, load'),
    'elt': ('extract load transform', 'extract-load-transform'),
    'data warehousing': ('data warehouse',),
    # QA, security and operating systems
    'quality assurance': ('qa',),
    'software testing': ('software tests',),
    'selenium webdriver': ('selenium web driver',),
    'playwright': ('microsoft playwright',),
    'cypress': ('cypress.io', 'cypress io'),
    'junit': ('j unit',),
    'pytest': ('py test',),
    'testng': ('test ng',),
    'apache jmeter': ('jmeter', 'j meter'),
    'test driven development': ('tdd', 'test-driven development'),
    'behavior driven development': ('bdd', 'behaviour driven development', 'behavior-driven development'),
    'oauth 2.0': ('oauth2', 'oauth 2', 'oauth2.0'),
    'openid connect': ('oidc', 'open id connect'),
    'identity and access management': ('iam', 'identity access management'),
    'microsoft entra id': ('azure active directory', 'azure ad', 'entra id'),
    'active directory': ('microsoft active directory', 'windows active directory'),
    'linux': ('gnu/linux', 'gnu linux'),
    'red hat enterprise linux': ('rhel', 'redhat enterprise linux'),
    'windows server': ('microsoft windows server',),
    # Embedded, electronics and automotive
    'embedded c': ('embedded-c',),
    'embedded c++': ('embedded cpp', 'embedded-c++', 'embedded c plus plus'),
    'rtos': ('real time operating system', 'real-time operating system'),
    'freertos': ('free rtos',),
    'embedded linux': ('embedded-linux',),
    'autosar': ('automotive open system architecture',),
    'autosar classic': ('classic autosar', 'autosar classic platform'),
    'autosar adaptive': ('adaptive autosar', 'autosar adaptive platform'),
    'can bus': ('controller area network', 'canbus', 'can-bus'),
    'can fd': ('can-fd', 'can flexible data rate'),
    'lin bus': ('local interconnect network', 'linbus'),
    'i2c': ('i²c', 'iic', 'inter-integrated circuit', 'inter integrated circuit'),
    'spi': ('serial peripheral interface',),
    'uart': ('universal asynchronous receiver transmitter', 'universal asynchronous receiver/transmitter'),
    'uds': ('unified diagnostic services',),
    'iso 26262': ('iso26262', 'iso-26262'),
    'matlab': ('mat lab', 'mathworks matlab'),
    'simulink': ('mathworks simulink',),
    'fpga': ('field programmable gate array', 'field-programmable gate array'),
    'vhdl': ('vhsic hardware description language',),
    'verilog': ('verilog hdl',),
    'systemverilog': ('system verilog', 'system-verilog'),
    # Enterprise applications and service management
    'servicenow': ('service now', 'service-now'),
    'it service management': ('itsm', 'it-service management', 'information technology service management'),
    'it operations management': ('itom', 'it-operations management'),
    'it infrastructure library': ('itil', 'information technology infrastructure library'),
    'configuration management database': ('cmdb',),
    'sap s/4hana': ('sap s4hana', 'sap s4 hana', 'sap s/4 hana', 's/4hana'),
    'sap hana': ('saphana',),
    'sap abap': ('abap', 'advanced business application programming'),
    'sap mm': ('sap materials management', 'sap material management'),
    'sap sd': ('sap sales and distribution', 'sap sales & distribution'),
    'sap fico': ('sap fi/co', 'sap fi co', 'sap finance and controlling'),
    'sap basis': ('sapbasis',),
    'salesforce': ('sales force', 'salesforce crm'),
    'microsoft dynamics 365': ('dynamics 365', 'dynamics365', 'ms dynamics 365'),
    'microsoft excel': ('ms excel', 'excel'),
    'microsoft power apps': ('powerapps', 'power apps', 'microsoft powerapps'),
    'microsoft power automate': ('power automate', 'microsoft flow'),
    'jira': ('atlassian jira',),
    'confluence': ('atlassian confluence',),
}

def normalize_label(value):
    value = unicodedata.normalize('NFKC', value).casefold().strip()
    # Normalize typography, not meaningful punctuation such as +, #, / or dots.
    value = value.translate(str.maketrans({'–': '-', '—': '-', '‑': '-'}))
    return re.sub(r'\s+', ' ', value)

def build_aliases(groups):
    aliases = {}
    for canonical, variants in groups.items():
        target = normalize_label(canonical)
        if not target:
            raise ValueError('Empty canonical skill')
        for variant in (canonical, *variants):
            key = normalize_label(variant)
            if not key:
                raise ValueError('Empty skill alias')
            if key in aliases and aliases[key] != target:
                raise ValueError(f'Conflicting skill alias: {key}')
            aliases[key] = target
    return aliases

ALIASES = build_aliases(SKILL_ALIASES)

def normalize(value):
    label = normalize_label(value)
    return ALIASES.get(label, label)
