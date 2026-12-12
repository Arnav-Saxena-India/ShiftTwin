"""LiFFT: how lifting adds up over a shift (Gallagher et al., 2017).

    D = n / 902416 x exp(0.038 x M + 0.32)
    R = e^Y / (1 + e^Y),  Y = 1.72 + 1.03 x log10(D)

M is the peak load moment in Nm: load weight in newtons times the horizontal
distance from the lumbar spine to the load, in metres. n is lifts per shift.
R is the probability that the job would be classed as high-risk. The equation
was validated for moments from 1.3 to 271 Nm.

Equations as restated in Zelik et al. (2022), doi:10.1016/j.apergo.2021.103619.
"""

VALID_MOMENT_NM = (1.3, 271.0)


def damage(moment_nm: float, lifts: float) -> float:
    raise NotImplementedError


def risk(damage: float) -> float:
    raise NotImplementedError


def limit_damage() -> float:
    """The damage at which risk reaches 50%."""
    raise NotImplementedError
