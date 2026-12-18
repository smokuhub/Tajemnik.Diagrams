# Security policy

Please report suspected vulnerabilities privately to the repository owner through GitHub's private vulnerability reporting feature. Do not publish exploit details before a fix is available.

The renderer avoids HTML parsing and dynamic code evaluation. Do not pass untrusted callback data into other APIs without validation.
