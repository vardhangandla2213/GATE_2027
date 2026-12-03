export interface SyllabusSubject { id: string; name: string; shortName: string; accent: string; icon: string; topics: string[] }

export const syllabus: SyllabusSubject[] = [
  { id: 'probability', name: 'Probability & Statistics', shortName: 'Probability', accent: '#a78bfa', icon: 'Sigma', topics: [
    'Counting', 'Permutations and combinations', 'Probability axioms', 'Sample space', 'Events', 'Independent events', 'Mutually exclusive events', 'Marginal probability', 'Conditional probability', 'Joint probability', 'Bayes theorem', 'Conditional expectation', 'Conditional variance', 'Mean, median and mode', 'Standard deviation', 'Correlation', 'Covariance', 'Random variables', 'Discrete and continuous distributions', 'PMF', 'PDF', 'CDF', 'Uniform distribution', 'Bernoulli distribution', 'Binomial distribution', 'Exponential distribution', 'Poisson distribution', 'Normal distribution', 'Standard normal distribution', 't distribution', 'Chi-square distribution', 'Conditional PDF', 'Central Limit Theorem', 'Confidence intervals', 'Hypothesis testing', 'z-test', 't-test', 'Chi-square test',
  ] },
  { id: 'linear-algebra', name: 'Linear Algebra', shortName: 'Linear Algebra', accent: '#60a5fa', icon: 'Grid2X2', topics: [
    'Vector spaces', 'Subspaces', 'Linear dependence', 'Linear independence', 'Matrix types', 'Projection matrices', 'Orthogonal matrices', 'Idempotent matrices', 'Partition matrices', 'Quadratic forms', 'Systems of linear equations', 'Gaussian elimination', 'Eigenvalues', 'Eigenvectors', 'Determinants', 'Rank', 'Nullity', 'Projections', 'LU decomposition', 'SVD',
  ] },
  { id: 'calculus', name: 'Calculus & Optimization', shortName: 'Calculus', accent: '#22d3ee', icon: 'Activity', topics: [
    'Functions of one variable', 'Limits', 'Continuity', 'Differentiability', 'Taylor series', 'Maxima', 'Minima', 'Single-variable optimization',
  ] },
  { id: 'programming', name: 'Programming, Data Structures & Algorithms', shortName: 'Programming', accent: '#34d399', icon: 'Code2', topics: [
    'Python programming', 'Stacks', 'Queues', 'Linked lists', 'Trees', 'Hash tables', 'Linear search', 'Binary search', 'Selection sort', 'Bubble sort', 'Insertion sort', 'Mergesort', 'Quicksort', 'Graph basics', 'Graph traversal', 'Shortest path',
  ] },
  { id: 'dbms', name: 'Database Management & Warehousing', shortName: 'DBMS', accent: '#fbbf24', icon: 'Database', topics: [
    'ER model', 'Relational model', 'Relational algebra', 'Tuple calculus', 'SQL', 'Integrity constraints', 'Normal forms', 'File organization', 'Indexing', 'Data types', 'Normalization', 'Discretization', 'Sampling', 'Compression', 'Multidimensional data models', 'Concept hierarchies', 'Measures', 'Categorization', 'Computations', 'Data warehouse schemas',
  ] },
  { id: 'ml', name: 'Machine Learning', shortName: 'Machine Learning', accent: '#fb7185', icon: 'BrainCircuit', topics: [
    'Regression', 'Classification', 'Simple linear regression', 'Multiple linear regression', 'Ridge regression', 'Logistic regression', 'K-nearest neighbours', 'Naive Bayes', 'Linear discriminant analysis', 'SVM', 'Decision trees', 'Bias-variance trade-off', 'LOOCV', 'K-fold cross-validation', 'Multi-layer perceptrons', 'Feed-forward neural networks', 'K-means', 'K-medoid', 'Hierarchical clustering', 'Top-down clustering', 'Bottom-up clustering', 'Single-linkage', 'Multiple-linkage', 'Dimensionality reduction', 'PCA',
  ] },
  { id: 'ai', name: 'Artificial Intelligence', shortName: 'AI', accent: '#c084fc', icon: 'Sparkles', topics: [
    'Informed search', 'Uninformed search', 'Adversarial search', 'Propositional logic', 'Predicate logic', 'Reasoning under uncertainty', 'Conditional independence', 'Variable elimination', 'Sampling',
  ] },
]

export const allTopics = syllabus.flatMap((subject) => subject.topics.map((topic) => ({ id: `${subject.id}:${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, subject: subject.name, topic })))
