import imageKit from "../configs/imageKit.js";
import User from "../models/User.js";
import fs from "fs";
import Car from "../models/Car.js";
import Booking from "../models/booking.js";

// API TO CHANGE ROLE OF USER
export const changeRoleToOwner = async (req, res) => {
  try {
    const { _id } = req.user;
    await User.findByIdAndUpdate(_id, { role: "owner" });
    res.json({ success: true, message: "Now you can list cars" });
  } catch (error) {
    console.log(error.message);

    res.json({ success: false, message: error.message });
  }
};

// API TO LIST CAR
export const addCar = async (req, res) => {
  try {
    const { _id } = req.user;
    let car = JSON.parse(req.body.carData);
    const imageFile = req.file;

    // Upload image to ImageKit
    const fileBuffer = fs.readFileSync(imageFile.path);
    const response = await imageKit.upload({
      file: fileBuffer,
      fileName: imageFile.originalname,
      folder: "/cars",
    });

    // optimization through imagekit URL transformations
    const optimizedImageUrl = imageKit.url({
      path: response.filePath,
      transformation: [
        {
          width: 1280, // resize option
          quality: "auto", // Auto compression
          format: "webp", // convert to mordern format
        },
      ],
    });

    const image = optimizedImageUrl;
    await Car.create({ ...car, owner: _id, image });

    res.json({ success: true, message: "Car Added" });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

//API TO LIST OWNER CARS
export const getOwnerCars = async (req, res) => {
  try {
    const { _id } = req.user;
    const cars = await Car.find({ owner: _id });
    res.json({ success: true, cars });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API TO TOGGLE CAR AVAILABILITY
// export const toggleCarAvailability = async (req, res) => {
//   try {
//     const { _id } = req.user;
//     const { carId } = req.body;
//     const car = await Car.findById(carId);

//     // checking if car belongs to the user
//     if (car.owner.toString() !== _id.toString()) {
//       res.json({ success: false, message: "Unauthorized" });
//     }

//     car.isAvailable = !car.isAvailable;

//     await car.save();
//     res.json({ success: true, message: "Availability Toggled" });
//   } catch (error) {
//     console.log(error.message);
//     res.json({ success: false, message: error.message });
//   }
// };
// API TO TOGGLE CAR AVAILABILITY
export const toggleCarAvailability = async (req, res) => {
  try {
    const { _id } = req.user || {};
    const { carId } = req.body;

    if (!_id) {
      return res
        .status(401)
        .json({ success: false, message: "User not authenticated" });
    }

    const car = await Car.findById(carId);

    if (!car) {
      return res.status(404).json({ success: false, message: "Car not found" });
    }

    if (car.owner.toString() !== _id.toString()) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    car.isAvailable = !car.isAvailable;
    await car.save();

    return res.json({ success: true, message: "Availability Toggled", car });
  } catch (error) {
    console.error("SERVER ERROR 👉", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

//API TO DELETE A CAR
export const deleteCar = async (req, res) => {
  try {
    const { _id } = req.user;
    const { carId } = req.body;
    const car = await Car.findById(carId);

    // checking if car belongs to the user
    if (car.owner.toString() !== _id.toString()) {
      res.json({ success: false, message: "Unauthorized" });
    }

    car.owner = null;
    car.isAvailable = false;

    await car.save();
    res.json({ success: true, message: "Car Removed" });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API TO GET DASHBOARD DATA
export const getDashboardData = async (req, res) => {
  try {
    const { _id, role } = req.user;
    if (role !== "owner") {
      return res.json({ success: false, message: "Unauthorized" });
    }

    const cars = await Car.find({ owner: _id });
    const bookings = await Booking.find({ owner: _id })
      .populate("car")
      .sort({ createdAt: -1 });

    const pendingBookings = await Booking.find({
      owner: _id,
      status: "pending",
    });

    const completedBookings = await Booking.find({
      owner: _id,
      status: "confirmed",
    });

    //Calcuate monthly revenue from bookings where ststus is confirmed
    const monthlyRevenue = bookings
      .slice()
      .filter((booking) => booking.status === "confirmed")
      .reduce((acc, booking) => acc + booking.price, 0);

    const dashboardData = {
      totalCars: cars.length,
      totalBookings: bookings.length,
      pendingBookings: pendingBookings.length,
      completedBookings: completedBookings.length,
      recentBookings: bookings.slice(0, 3),
      monthlyRevenue,
    };

    res.json({ success: true, dashboardData });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

//API to update user image
export const updateUserImage = async (req, res) => {
  try {
    const { _id } = req.user;
    const imageFile = req.file;

    // Upload image to ImageKit
    const fileBuffer = fs.readFileSync(imageFile.path);
    const response = await imageKit.upload({
      file: fileBuffer,
      fileName: imageFile.originalname,
      folder: "/users",
    });

    // optimization through imagekit URL transformations
    const optimizedImageUrl = imageKit.url({
      path: response.filePath,
      transformation: [
        {
          width: 400, // resize option
          quality: "auto", // Auto compression
          format: "webp", // convert to mordern format
        },
      ],
    });

    const image = optimizedImageUrl;

    await User.findByIdAndUpdate(_id, { image });
    res.json({ success: true, message: "Image Updated" });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};
