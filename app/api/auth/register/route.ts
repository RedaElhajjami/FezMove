import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { prisma } from "@/app/lib/db"


export async function POST(request: NextRequest) {
  try {
    const { nom, prenom, email, password, fullName } = await request.json()

    // Validation
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      )
    }

    let firstName = nom
    let lastName = prenom

    // If fullName is provided instead of nom/prenom, split it
    if (fullName && !nom && !prenom) {
      const nameParts = fullName.trim().split(/\s+/)
      firstName = nameParts[0]
      lastName = nameParts.slice(1).join(" ") || ""
    }

    if (!firstName || !lastName) {
      return NextResponse.json(
        { error: "First name and last name are required" },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 409 }
      )
    }

    // Hash password
    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    // Create user
    const user = await prisma.user.create({
      data: {
        nom: firstName,
        prenom: lastName,
        email,
        password: hashedPassword,
        role: "USAGER", // Default role for new registrations
      },
    })

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        nom: user.nom,
        prenom: user.prenom,
      },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    )

    // Create response
    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          nom: user.nom,
          prenom: user.prenom,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
        },
        token,
      },
      { status: 201 }
    )

    // Set token in cookie
    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    })

    return response
  } catch (error) {
    console.error("Register error:", error)
    return NextResponse.json(
      { error: "An error occurred during registration" },
      { status: 500 }
    )
  }
}
